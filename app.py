import os
import re
import xml.etree.ElementTree as ET
import urllib.request
import requests
from flask import Flask, render_template, jsonify
from datetime import datetime

app = Flask(__name__)

FEED_URL = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"
# Simple in-memory cache for the feed
feed_cache = {
    "data": None,
    "last_fetched": None
}
CACHE_DURATION_SECS = 300  # 5 minutes

def clean_html_and_extract_text(html_content):
    """Strips HTML tags and normalizes spaces for plain text representation."""
    # Remove script and style tags
    clean = re.sub(r'<(script|style).*?>.*?</\1>', '', html_content, flags=re.DOTALL | re.IGNORECASE)
    # Remove other tags
    clean = re.sub(r'<[^>]+>', '', clean)
    # Replace HTML entities
    clean = clean.replace('&nbsp;', ' ').replace('&amp;', '&').replace('&lt;', '<').replace('&gt;', '>')
    # Normalize whitespaces
    clean = re.sub(r'\s+', ' ', clean).strip()
    return clean

def parse_xml_feed(xml_content):
    """Parses the Atom XML feed into a structured JSON-serializable list."""
    try:
        root = ET.fromstring(xml_content)
    except ET.ParseError as e:
        print(f"XML parsing failed: {e}")
        return []

    # Atom feeds use namespaces
    namespaces = {'atom': 'http://www.w3.org/2005/Atom'}
    
    entries = []
    
    for entry in root.findall('atom:entry', namespaces):
        title_el = entry.find('atom:title', namespaces)
        updated_el = entry.find('atom:updated', namespaces)
        content_el = entry.find('atom:content', namespaces)
        
        # Extract alternate link
        link_href = ""
        for link in entry.findall('atom:link', namespaces):
            if link.get('rel') == 'alternate' or not link.get('rel'):
                link_href = link.get('href', '')
                break
                
        date_str = title_el.text if title_el is not None else "Unknown Date"
        updated_str = updated_el.text if updated_el is not None else ""
        content_html = content_el.text if content_el is not None else ""
        
        # Parse the content HTML into individual updates
        updates = []
        if content_html:
            # We split the html using <h3> tags to isolate each update (Feature, Issue, Announcement etc.)
            parts = re.split(r'(<h3>.*?</h3>)', content_html, flags=re.DOTALL | re.IGNORECASE)
            
            current_type = "Update"
            for part in parts:
                part = part.strip()
                if not part:
                    continue
                
                # Check if it's a header
                header_match = re.match(r'<h3>(.*?)</h3>', part, flags=re.DOTALL | re.IGNORECASE)
                if header_match:
                    current_type = header_match.group(1).strip()
                else:
                    text_content = clean_html_and_extract_text(part)
                    updates.append({
                        "type": current_type,
                        "html": part,
                        "text": text_content
                    })
        
        # If no updates were successfully parsed, add the whole HTML as one update
        if not updates and content_html:
            updates.append({
                "type": "Update",
                "html": content_html,
                "text": clean_html_and_extract_text(content_html)
            })

        entries.append({
            "date": date_str,
            "updated": updated_str,
            "link": link_href,
            "updates": updates
        })
        
    return entries

def fetch_feed_data():
    """Fetches feed data with in-memory caching."""
    now = datetime.now()
    if (feed_cache["data"] is not None and 
            feed_cache["last_fetched"] is not None and 
            (now - feed_cache["last_fetched"]).total_seconds() < CACHE_DURATION_SECS):
        return feed_cache["data"], True  # Cache hit
        
    try:
        # Try requests first
        response = requests.get(FEED_URL, timeout=15)
        response.raise_for_status()
        xml_data = response.content
    except Exception as e:
        print(f"Requests fetch failed: {e}. Falling back to urllib.")
        try:
            # Fallback to urllib
            with urllib.request.urlopen(FEED_URL, timeout=15) as conn:
                xml_data = conn.read()
        except Exception as e2:
            print(f"Urllib fallback fetch failed: {e2}")
            # If cache is available, return stale cache instead of failing completely
            if feed_cache["data"] is not None:
                return feed_cache["data"], True
            raise e2

    parsed_data = parse_xml_feed(xml_data)
    
    # Save to cache
    feed_cache["data"] = parsed_data
    feed_cache["last_fetched"] = now
    return parsed_data, False  # Cache miss / Live fetch

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/release-notes')
def get_release_notes():
    try:
        data, is_cached = fetch_feed_data()
        return jsonify({
            "success": True,
            "cached": is_cached,
            "timestamp": feed_cache["last_fetched"].isoformat() if feed_cache["last_fetched"] else None,
            "data": data
        })
    except Exception as e:
        return jsonify({
            "success": False,
            "error": str(e)
        }), 500

if __name__ == '__main__':
    # Enable debugging and listen on all interfaces
    app.run(host='0.0.0.0', port=5000, debug=True)
