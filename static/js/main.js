document.addEventListener('DOMContentLoaded', () => {
    // Application State
    let releaseData = [];
    let selectedUpdate = null;
    let currentFilter = 'all';
    let searchQuery = '';

    // DOM Elements
    const releaseListContainer = document.getElementById('release-list');
    const searchInput = document.getElementById('search-input');
    const refreshBtn = document.getElementById('refresh-btn');
    const refreshSpinner = document.getElementById('refresh-spinner');
    const filterTagsContainer = document.getElementById('filter-tags');
    const composerPlaceholder = document.getElementById('composer-placeholder');
    const composerForm = document.getElementById('composer-form');
    const tweetTextarea = document.getElementById('tweet-textarea');
    const charCounter = document.getElementById('char-counter');
    const tweetBtn = document.getElementById('tweet-btn');
    const themeToggleBtn = document.getElementById('theme-toggle');
    const metaTimestamp = document.getElementById('meta-timestamp');
    const updateCountBadge = document.getElementById('update-count-badge');
    const hashtagBtns = document.querySelectorAll('.hashtag-btn');

    // Theme Management
    function initTheme() {
        const savedTheme = localStorage.getItem('theme') || 'dark';
        document.documentElement.setAttribute('data-theme', savedTheme);
        updateThemeToggleIcon(savedTheme);
    }

    function toggleTheme() {
        const currentTheme = document.documentElement.getAttribute('data-theme');
        const newTheme = currentTheme === 'light' ? 'dark' : 'light';
        document.documentElement.setAttribute('data-theme', newTheme);
        localStorage.setItem('theme', newTheme);
        updateThemeToggleIcon(newTheme);
    }

    function updateThemeToggleIcon(theme) {
        if (theme === 'light') {
            themeToggleBtn.innerHTML = `
                <svg width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                    <path d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364-6.364l-.707.707M6.343 17.657l-.707.707m0-12.728l.707.707m11.32 11.32l.707-.707M12 7a5 5 0 100 10 5 5 0 000-10z"></path>
                </svg> Light
            `;
        } else {
            themeToggleBtn.innerHTML = `
                <svg width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                    <path d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z"></path>
                </svg> Dark
            `;
        }
    }

    // Initialize Page
    initTheme();
    fetchReleaseNotes();

    // Event Listeners
    themeToggleBtn.addEventListener('click', toggleTheme);
    refreshBtn.addEventListener('click', fetchReleaseNotes);
    searchInput.addEventListener('input', (e) => {
        searchQuery = e.target.value.toLowerCase().trim();
        renderReleaseNotes();
    });

    hashtagBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const tag = btn.getAttribute('data-tag');
            insertHashtag(tag);
        });
    });

    tweetTextarea.addEventListener('input', updateCharCount);

    tweetBtn.addEventListener('click', () => {
        const text = encodeURIComponent(tweetTextarea.value);
        const url = `https://twitter.com/intent/tweet?text=${text}`;
        window.open(url, '_blank', 'noopener,noreferrer');
    });

    // Fetch Release Notes
    async function fetchReleaseNotes() {
        showLoadingState();
        try {
            const response = await fetch('/api/release-notes');
            const result = await response.json();
            
            if (result.success) {
                releaseData = result.data;
                // Update Metadata Timestamp
                if (result.timestamp) {
                    const fetchDate = new Date(result.timestamp);
                    metaTimestamp.textContent = `Last refreshed: ${fetchDate.toLocaleTimeString()}`;
                }
                renderReleaseNotes();
            } else {
                showErrorState(result.error || 'Failed to fetch release notes.');
            }
        } catch (error) {
            console.error('Fetch Error:', error);
            showErrorState('Network error occurred while fetching release notes.');
        } finally {
            hideLoadingState();
        }
    }

    function showLoadingState() {
        refreshBtn.disabled = true;
        refreshSpinner.style.display = 'inline-block';
        releaseListContainer.innerHTML = '';
        for (let i = 0; i < 3; i++) {
            const skeleton = document.createElement('div');
            skeleton.className = 'skeleton-card';
            releaseListContainer.appendChild(skeleton);
        }
    }

    function hideLoadingState() {
        refreshBtn.disabled = false;
        refreshSpinner.style.display = 'none';
    }

    function showErrorState(message) {
        releaseListContainer.innerHTML = `
            <div class="empty-state glass">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <circle cx="12" cy="12" r="10"></circle>
                    <line x1="12" y1="8" x2="12" y2="12"></line>
                    <line x1="12" y1="16" x2="12.01" y2="16"></line>
                </svg>
                <h3>Error Loading Feed</h3>
                <p>${message}</p>
                <button class="btn btn-primary" style="margin-top: 1rem;" id="retry-btn">Retry</button>
            </div>
        `;
        document.getElementById('retry-btn')?.addEventListener('click', fetchReleaseNotes);
    }

    // Render Release Notes
    function renderReleaseNotes() {
        releaseListContainer.innerHTML = '';
        let totalCount = 0;
        let filteredEntriesCount = 0;

        releaseData.forEach(entry => {
            const filteredUpdates = entry.updates.filter(update => {
                const matchesType = currentFilter === 'all' || update.type.toLowerCase() === currentFilter;
                const matchesSearch = !searchQuery || 
                    update.text.toLowerCase().includes(searchQuery) || 
                    entry.date.toLowerCase().includes(searchQuery) ||
                    update.type.toLowerCase().includes(searchQuery);
                return matchesType && matchesSearch;
            });

            totalCount += entry.updates.length;
            if (filteredUpdates.length === 0) return;

            filteredEntriesCount += filteredUpdates.length;

            // Create Group for the Date
            const dateGroup = document.createElement('div');
            dateGroup.className = 'date-group';

            const dateHeader = document.createElement('div');
            dateHeader.className = 'date-header';
            
            // Format Link
            const linkHtml = entry.link ? `
                <a href="${entry.link}" target="_blank" rel="noopener" class="date-link">
                    View Official Notes 
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path>
                        <polyline points="15 3 21 3 21 9"></polyline>
                        <line x1="10" y1="14" x2="21" y2="3"></line>
                    </svg>
                </a>
            ` : '';

            dateHeader.innerHTML = `
                <span>${entry.date}</span>
                ${linkHtml}
            `;
            dateGroup.appendChild(dateHeader);

            // Add each update in this date
            filteredUpdates.forEach(update => {
                const updateCard = document.createElement('div');
                const isSelected = selectedUpdate && selectedUpdate.id === `${entry.date}-${update.text.substring(0,20)}`;
                updateCard.className = `update-card ${isSelected ? 'selected' : ''}`;
                
                const badgeClass = update.type.toLowerCase();
                
                updateCard.innerHTML = `
                    <div class="update-meta">
                        <div class="badge-and-label">
                            <span class="type-badge ${badgeClass}">${update.type}</span>
                        </div>
                        <input type="checkbox" class="select-checkbox" ${isSelected ? 'checked' : ''} />
                    </div>
                    <div class="update-description">
                        ${update.html}
                    </div>
                `;

                // Handle clicking the card to select it for tweeting
                updateCard.addEventListener('click', (e) => {
                    // Avoid double toggle if clicking checkbox directly
                    if (e.target.className === 'select-checkbox') {
                        e.stopPropagation();
                    }
                    toggleSelectUpdate(entry, update, updateCard);
                });

                // Checkbox specific handler
                const checkbox = updateCard.querySelector('.select-checkbox');
                checkbox.addEventListener('change', () => {
                    toggleSelectUpdate(entry, update, updateCard);
                });

                dateGroup.appendChild(updateCard);
            });

            releaseListContainer.appendChild(dateGroup);
        });

        // Update badge count
        updateCountBadge.textContent = `${filteredEntriesCount} shown`;

        // If no updates fit filters
        if (filteredEntriesCount === 0) {
            releaseListContainer.innerHTML = `
                <div class="empty-state glass">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <circle cx="11" cy="11" r="8"></circle>
                        <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
                    </svg>
                    <h3>No updates found</h3>
                    <p>Try resetting filters or changing your search terms.</p>
                </div>
            `;
        }
    }

    // Toggle selected update
    function toggleSelectUpdate(entry, update, cardElement) {
        const updateId = `${entry.date}-${update.text.substring(0,20)}`;
        
        // Remove selection from previous card if any
        document.querySelectorAll('.update-card').forEach(card => {
            card.classList.remove('selected');
            const chk = card.querySelector('.select-checkbox');
            if (chk) chk.checked = false;
        });

        if (selectedUpdate && selectedUpdate.id === updateId) {
            // Deselect
            selectedUpdate = null;
            composerPlaceholder.style.display = 'flex';
            composerForm.style.display = 'none';
        } else {
            // Select
            selectedUpdate = {
                id: updateId,
                date: entry.date,
                type: update.type,
                text: update.text,
                link: entry.link
            };
            
            cardElement.classList.add('selected');
            const chk = cardElement.querySelector('.select-checkbox');
            if (chk) chk.checked = true;

            composerPlaceholder.style.display = 'none';
            composerForm.style.display = 'flex';
            
            // Generate Draft Tweet
            generateDraftTweet();
        }
    }

    // Generate Tweet Draft
    function generateDraftTweet() {
        if (!selectedUpdate) return;
        
        const typePrefix = selectedUpdate.type ? `[${selectedUpdate.type}] ` : '';
        const dateSuffix = ` (${selectedUpdate.date})`;
        const urlPart = selectedUpdate.link ? `\n\nLink: ${selectedUpdate.link}` : '';
        
        // Max characters in tweet = 280. 
        // URLs are counted as 23 characters in Twitter, so link takes 23 characters + 7 for "\n\nLink: " = 30 characters.
        // Let's truncate the text to fit comfortably.
        const fixedLength = typePrefix.length + dateSuffix.length + (selectedUpdate.link ? 30 : 0) + 12; // 12 for general buffer/hashtags
        const availableTextLen = 280 - fixedLength;
        
        let tweetText = selectedUpdate.text;
        if (tweetText.length > availableTextLen) {
            tweetText = tweetText.substring(0, availableTextLen - 3) + '...';
        }
        
        tweetTextarea.value = `BigQuery Update: ${typePrefix}${tweetText}${dateSuffix}${urlPart}`;
        updateCharCount();
    }

    // Update character counter and button state
    function updateCharCount() {
        const text = tweetTextarea.value;
        
        // Calculate length accounting for Twitter's 23-char URL logic
        // Simple regex to extract urls
        const urlRegex = /(https?:\/\/[^\s]+)/g;
        const urls = text.match(urlRegex) || [];
        
        let calculatedLength = text.length;
        urls.forEach(url => {
            calculatedLength = calculatedLength - url.length + 23;
        });

        charCounter.textContent = `${calculatedLength} / 280`;

        if (calculatedLength > 280) {
            charCounter.className = 'char-counter over-limit';
            tweetBtn.disabled = true;
        } else if (calculatedLength > 250) {
            charCounter.className = 'char-counter near-limit';
            tweetBtn.disabled = false;
        } else {
            charCounter.className = 'char-counter';
            tweetBtn.disabled = false;
        }
    }

    // Insert tag in editor
    function insertHashtag(tag) {
        if (!selectedUpdate) return;
        
        const currentText = tweetTextarea.value.trim();
        if (currentText.includes(tag)) return; // Already exists
        
        // Add spaces appropriately
        tweetTextarea.value = `${currentText} ${tag}`;
        updateCharCount();
    }

    // Tag Filtering Event Listener Setup
    filterTagsContainer.addEventListener('click', (e) => {
        if (e.target.classList.contains('filter-tag')) {
            // Remove active class
            document.querySelectorAll('.filter-tag').forEach(tag => tag.classList.remove('active'));
            // Add active class
            e.target.classList.add('active');
            
            currentFilter = e.target.getAttribute('data-filter');
            renderReleaseNotes();
        }
    });
});
