

// ****CURRENTLY NOT USING THIS FILE; INCORPORATED INTO INDEX.HTML 



// WeatherWear Application
const API_BASE_URL = 'http://localhost:5000/api';

// Application State
const app = {
    user: null,
    token: null,
    currentOutfitData: null,
    savedOutfits: [],
    
    // Initialize app
    init() {
        this.checkAuth();
        this.setupEventListeners();
    },
    
    // Check if user is logged in
    async checkAuth() {
        const token = localStorage.getItem('weatherwear_token');
        if (token) {
            try {
                const response = await fetch(`${API_BASE_URL}/auth/verify`, {
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                
                if (response.ok) {
                    const data = await response.json();
                    this.setUser(data.user, token);
                } else {
                    localStorage.removeItem('weatherwear_token');
                }
            } catch (error) {
                console.error('Auth check failed:', error);
                localStorage.removeItem('weatherwear_token');
            }
        }
    },
    
    // Set logged in user
    setUser(user, token) {
        this.user = user;
        this.token = token;
        localStorage.setItem('weatherwear_token', token);
        
        // Update UI
        document.getElementById('authButtons').style.display = 'none';
        document.getElementById('userMenu').style.display = 'block';
        document.getElementById('userName').textContent = user.name;
        document.getElementById('actionBar').style.display = 'flex';
    },
    
    // Logout
    logout() {
        this.user = null;
        this.token = null;
        localStorage.removeItem('weatherwear_token');
        
        // Update UI
        document.getElementById('authButtons').style.display = 'flex';
        document.getElementById('userMenu').style.display = 'none';
        document.getElementById('userDropdown').classList.remove('active');
        document.getElementById('actionBar').style.display = 'none';
        
        this.showView('home');
        this.showToast('Logged out successfully');
    },
    
    // Setup event listeners
    setupEventListeners() {
        // Outfit form
        document.getElementById('outfitForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.getOutfitRecommendation();
        });
        
        // Login form
        document.getElementById('loginForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleLogin();
        });
        
        // Register form
        document.getElementById('registerForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleRegister();
        });
        
        // Close modals on overlay click
        document.querySelectorAll('.modal-overlay').forEach(modal => {
            modal.addEventListener('click', (e) => {
                if (e.target === modal) {
                    this.closeModals();
                }
            });
        });
        
        // Close dropdown when clicking outside
        document.addEventListener('click', (e) => {
            if (!e.target.closest('.user-menu')) {
                document.getElementById('userDropdown').classList.remove('active');
            }
        });
    },
    
    // Modal functions
    showLoginModal() {
        this.closeModals();
        document.getElementById('loginModal').classList.add('active');
        document.getElementById('loginError').classList.remove('active');
    },
    
    showRegisterModal() {
        this.closeModals();
        document.getElementById('registerModal').classList.add('active');
        document.getElementById('registerError').classList.remove('active');
    },
    
    closeModals() {
        document.querySelectorAll('.modal-overlay').forEach(modal => {
            modal.classList.remove('active');
        });
    },
    
    toggleUserDropdown() {
        document.getElementById('userDropdown').classList.toggle('active');
    },
    
    // Auth handlers
    async handleLogin() {
        const username = document.getElementById('loginUsername').value;
        const password = document.getElementById('loginPassword').value;
        const errorEl = document.getElementById('loginError');
        
        try {
            const response = await fetch(`${API_BASE_URL}/auth/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, password })
            });
            
            const data = await response.json();
            
            if (response.ok) {
                this.setUser(data.user, data.token);
                this.closeModals();
                this.showToast('Welcome back!');
                document.getElementById('loginForm').reset();
            } else {
                errorEl.textContent = data.error;
                errorEl.classList.add('active');
            }
        } catch (error) {
            errorEl.textContent = 'Connection error. Please try again.';
            errorEl.classList.add('active');
        }
    },
    
    async handleRegister() {
        const name = document.getElementById('registerName').value;
        const username = document.getElementById('registerUsername').value;
        const password = document.getElementById('registerPassword').value;
        const errorEl = document.getElementById('registerError');
        
        try {
            const response = await fetch(`${API_BASE_URL}/auth/register`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name, username, password })
            });
            
            const data = await response.json();
            
            if (response.ok) {
                this.setUser(data.user, data.token);
                this.closeModals();
                this.showToast('Account created! Welcome to WeatherWear!');
                document.getElementById('registerForm').reset();
            } else {
                errorEl.textContent = data.error;
                errorEl.classList.add('active');
            }
        } catch (error) {
            errorEl.textContent = 'Connection error. Please try again.';
            errorEl.classList.add('active');
        }
    },
    
    // View navigation
    showView(viewName) {
        document.querySelectorAll('.view').forEach(view => {
            view.classList.remove('active');
        });
        document.getElementById(`${viewName}View`).classList.add('active');
        
        if (viewName === 'profile') {
            this.loadProfile();
        }
    },
    
    showProfile() {
        if (!this.user) {
            this.showLoginModal();
            return;
        }
        this.showView('profile');
        document.getElementById('userDropdown').classList.remove('active');
    },
    
    showSavedOutfits() {
        if (!this.user) {
            this.showLoginModal();
            return;
        }
        this.showView('profile');
        document.getElementById('userDropdown').classList.remove('active');
        // Scroll to saved outfits section
        setTimeout(() => {
            document.querySelector('.saved-outfits-grid').scrollIntoView({ behavior: 'smooth' });
        }, 100);
    },
    
    // Outfit recommendation
    async getOutfitRecommendation() {
        const location = document.getElementById('location').value;
        const mood = document.getElementById('mood').value;
        const style_preference = document.getElementById('style').value;
        const color_preference = document.getElementById('color').value;
        
        // Show loading
        document.getElementById('loadingContainer').classList.add('active');
        document.getElementById('resultsContainer').classList.remove('active');
        document.getElementById('submitBtn').disabled = true;
        
        try {
            const headers = { 'Content-Type': 'application/json' };
            if (this.token) {
                headers['Authorization'] = `Bearer ${this.token}`;
            }
            
            const response = await fetch(`${API_BASE_URL}/outfit-recommendation`, {
                method: 'POST',
                headers: headers,
                body: JSON.stringify({
                    location,
                    mood,
                    style_preference,
                    color_preference
                })
            });
            
            const data = await response.json();
            
            if (response.ok) {
                this.currentOutfitData = {
                    ...data,
                    mood,
                    style_preference,
                    color_preference
                };
                this.displayOutfit(data);
                
                if (data.personalized) {
                    document.getElementById('personalizedText').textContent = '✨ Personalized just for you based on your saved outfits';
                }
            } else {
                throw new Error(data.error || 'Failed to get recommendation');
            }
        } catch (error) {
            this.showToast(error.message, 'error');
        } finally {
            document.getElementById('loadingContainer').classList.remove('active');
            document.getElementById('submitBtn').disabled = false;
        }
    },
    
    // Display outfit results
    displayOutfit(data) {
        // Weather
        document.getElementById('locationDisplay').textContent = data.location;
        document.getElementById('temperature').textContent = `${data.weather.temperature}°`;
        document.getElementById('condition').textContent = data.weather.description;
        document.getElementById('humidity').textContent = `${data.weather.humidity}%`;
        document.getElementById('windSpeed').textContent = `${data.weather.wind_speed} mph`;
        
        // Outfit items
        const outfitGrid = document.getElementById('outfitGrid');
        outfitGrid.innerHTML = '';
        
        const items = ['top', 'bottom', 'outerwear', 'footwear'];
        const icons = { top: '👕', bottom: '👖', outerwear: '🧥', footwear: '👟' };
        
        items.forEach((item, index) => {
            if (item === 'outerwear' && (!data.outfit[item] || data.outfit[item] === 'None needed')) {
                return;
            }
            
            const card = document.createElement('div');
            card.className = 'outfit-card';
            card.style.animationDelay = `${index * 0.1}s`;
            
            // Image
            const imageWrapper = document.createElement('div');
            imageWrapper.className = 'outfit-image-wrapper';
            
            if (data.outfit_images && data.outfit_images[item]) {
                const img = document.createElement('img');
                img.src = data.outfit_images[item].url;
                img.alt = data.outfit[item];
                img.className = 'outfit-image';
                img.loading = 'lazy';
                imageWrapper.appendChild(img);
            } else {
                const placeholder = document.createElement('div');
                placeholder.className = 'image-placeholder';
                placeholder.textContent = icons[item];
                imageWrapper.appendChild(placeholder);
            }
            
            // Info
            const info = document.createElement('div');
            info.className = 'outfit-info';
            
            info.innerHTML = `
                <div class="outfit-category">${item.toUpperCase()}</div>
                <div class="outfit-description">${data.outfit[item]}</div>
                ${data.outfit_images && data.outfit_images[item] ? `
                    <div class="photo-credit">
                        Photo by <a href="${data.outfit_images[item].photographer_url}" target="_blank">${data.outfit_images[item].photographer}</a>
                    </div>
                ` : ''}
            `;
            
            card.appendChild(imageWrapper);
            card.appendChild(info);
            outfitGrid.appendChild(card);
        });
        
        // Accessories
        const accessoriesGrid = document.getElementById('accessoriesGrid');
        accessoriesGrid.innerHTML = '';
        data.outfit.accessories.forEach(accessory => {
            const tag = document.createElement('div');
            tag.className = 'accessory-tag';
            tag.textContent = accessory;
            accessoriesGrid.appendChild(tag);
        });
        
        // Color palette
        const paletteGrid = document.getElementById('paletteGrid');
        paletteGrid.innerHTML = '';
        data.color_palette.forEach(color => {
            const swatch = document.createElement('div');
            swatch.className = 'color-swatch';
            // Get hex color from backend if available, otherwise use default
            swatch.style.backgroundColor = this.getColorHex(color);
            swatch.textContent = color;
            paletteGrid.appendChild(swatch);
        });
        
        // Tips
        document.getElementById('styleTips').textContent = data.style_tips;
        
        // Show results
        document.getElementById('resultsContainer').classList.add('active');
        setTimeout(() => {
            document.getElementById('resultsContainer').scrollIntoView({ 
                behavior: 'smooth', 
                block: 'start' 
            });
        }, 100);
    },
    
    // Helper function to get color hex
    getColorHex(colorName) {
        const colors = {
            'Ivory': '#FFFFF0', 'Charcoal': '#36454F', 'Taupe': '#B38B6D', 'Stone': '#928E85',
            'Cream': '#FFFDD0', 'Navy': '#000080', 'Beige': '#F5F5DC', 'Gray': '#808080',
            'Off-White': '#FAF9F6', 'Black': '#000000', 'Camel': '#C19A6B', 'Silver': '#C0C0C0',
            'Bone': '#E3DAC9', 'Slate': '#708090', 'Sand': '#C2B280', 'Pewter': '#8BA8B7',
            'Ecru': '#C2B280', 'Graphite': '#383428', 'Khaki': '#C3B091', 'Ash': '#B2BEB5',
            'Terracotta': '#E2725B', 'Mustard': '#FFDB58', 'Rust': '#B7410E',
            'Burnt Orange': '#CC5500', 'Golden': '#FFD700', 'Cinnamon': '#D2691E', 'Wheat': '#F5DEB3',
            'Coral': '#FF7F50', 'Amber': '#FFBF00', 'Clay': '#B66A50', 'Honey': '#FFC30B',
            'Sienna': '#A0522D', 'Saffron': '#F4C430', 'Bronze': '#CD7F32', 'Caramel': '#FFD59A',
            'Peach': '#FFE5B4', 'Ochre': '#CC7722', 'Copper': '#B87333', 'Buff': '#F0DC82',
            'Slate Blue': '#6A5ACD', 'Mint': '#98FF98', 'Lavender': '#E6E6FA', 'Ice': '#D6F1FF',
            'Teal': '#008080', 'Periwinkle': '#CCCCFF', 'Steel': '#4682B4',
            'Cobalt': '#0047AB', 'Sage': '#9DC183', 'Lilac': '#C8A2C8',
            'Indigo': '#4B0082', 'Seafoam': '#93E9BE', 'Mauve': '#E0B0FF', 'Frost': '#E1F4F3',
            'Denim': '#1560BD', 'Aqua': '#00FFFF', 'Violet': '#8F00FF', 'Platinum': '#E5E4E2',
            'Ruby': '#E0115F', 'Emerald': '#50C878', 'Sapphire': '#0F52BA', 'Sunflower': '#FFDA03',
            'Crimson': '#DC143C', 'Kelly Green': '#4CBB17', 'Royal Blue': '#4169E1', 'Lemon': '#FFF700',
            'Magenta': '#FF00FF', 'Lime': '#00FF00', 'Electric Blue': '#7DF9FF', 'Tangerine': '#F28500',
            'Cherry': '#DE3163', 'Forest': '#228B22', 'Gold': '#FFD700',
            'Fuchsia': '#FF00FF', 'Jade': '#00A86B', 'Azure': '#007FFF', 'Marigold': '#EAA221'
        };
        if (colors[colorName]) return colors[colorName];

        const condensedName = (colorName || '').replace(/\s+/g, '').toLowerCase();
        for (const [name, hex] of Object.entries(colors)) {
            if (name.replace(/\s+/g, '').toLowerCase() === condensedName) {
                return hex;
            }
        }

        const cssCheck = new Option().style;
        cssCheck.color = '';
        cssCheck.color = colorName || '';
        if (cssCheck.color) return colorName;

        return this.generateFallbackColor(colorName || 'palette');
    },

    generateFallbackColor(seedText) {
        let hash = 0;
        for (let i = 0; i < seedText.length; i += 1) {
            hash = seedText.charCodeAt(i) + ((hash << 5) - hash);
        }

        const hue = Math.abs(hash) % 360;
        return `hsl(${hue}, 58%, 66%)`;
    },
    
    // Save outfit
    async saveCurrentOutfit() {
        if (!this.user) {
            this.showLoginModal();
            this.showToast('Please log in to save outfits', 'error');
            return;
        }
        
        if (!this.currentOutfitData) {
            this.showToast('No outfit to save', 'error');
            return;
        }
        
        try {
            const response = await fetch(`${API_BASE_URL}/outfits/save`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${this.token}`
                },
                body: JSON.stringify(this.currentOutfitData)
            });
            
            if (response.ok) {
                this.showToast('Outfit saved to your collection!');
            } else {
                const data = await response.json();
                throw new Error(data.error);
            }
        } catch (error) {
            this.showToast(error.message, 'error');
        }
    },
    
    // Profile functions
    async loadProfile() {
        if (!this.user) return;
        
        try {
            const response = await fetch(`${API_BASE_URL}/user/profile`, {
                headers: { 'Authorization': `Bearer ${this.token}` }
            });
            
            if (response.ok) {
                const data = await response.json();
                this.displayProfile(data);
            }
        } catch (error) {
            this.showToast('Failed to load profile', 'error');
        }
    },
    
    displayProfile(data) {
        // Header
        document.getElementById('profileName').textContent = data.user.name;
        document.getElementById('profileUsername').textContent = '@' + data.user.username;
        
        // Stats
        document.getElementById('savedCount').textContent = data.saved_outfits.length;
        document.getElementById('preferredStyle').textContent = 
            data.learned_preferences?.consistent_style || '-';
        document.getElementById('preferredColors').textContent = 
            data.learned_preferences?.consistent_color || '-';
        
        // Custom colors
        this.displayCustomColors(data.user.custom_colors);
        
        // Saved outfits
        this.savedOutfits = data.saved_outfits || [];
        this.displaySavedOutfits(data.saved_outfits);
    },
    
    displayCustomColors(colors) {
        const grid = document.getElementById('customColorsGrid');
        grid.innerHTML = '';
        
        colors.forEach((color, index) => {
            const tag = document.createElement('div');
            tag.className = 'custom-color-tag';
            tag.innerHTML = `
                <div class="color-preview" style="background-color: ${this.getColorHex(color)}"></div>
                <span>${color}</span>
                <span class="remove-color" onclick="app.removeCustomColor(${index})">×</span>
            `;
            grid.appendChild(tag);
        });
    },
    
    async addCustomColor() {
        const input = document.getElementById('colorNameInput');
        const colorName = input.value.trim();
        
        if (!colorName) return;
        
        const currentColors = this.user.custom_colors || [];
        if (currentColors.length >= 10) {
            this.showToast('Maximum 10 colors allowed', 'error');
            return;
        }
        
        const newColors = [...currentColors, colorName];
        
        try {
            const response = await fetch(`${API_BASE_URL}/user/colors`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${this.token}`
                },
                body: JSON.stringify({ colors: newColors })
            });
            
            if (response.ok) {
                const data = await response.json();
                this.user.custom_colors = data.custom_colors;
                this.displayCustomColors(data.custom_colors);
                input.value = '';
                this.showToast('Color added!');
            }
        } catch (error) {
            this.showToast('Failed to add color', 'error');
        }
    },
    
    async removeCustomColor(index) {
        const currentColors = [...this.user.custom_colors];
        currentColors.splice(index, 1);
        
        try {
            const response = await fetch(`${API_BASE_URL}/user/colors`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${this.token}`
                },
                body: JSON.stringify({ colors: currentColors })
            });
            
            if (response.ok) {
                const data = await response.json();
                this.user.custom_colors = data.custom_colors;
                this.displayCustomColors(data.custom_colors);
                this.showToast('Color removed');
            }
        } catch (error) {
            this.showToast('Failed to remove color', 'error');
        }
    },

    getSavedOutfitCoverImage(outfit) {
        if (!outfit || !outfit.outfit_images) return null;

        const priorityItems = ['top', 'outerwear', 'bottom', 'footwear'];
        for (const item of priorityItems) {
            const imageObj = outfit.outfit_images[item];
            if (imageObj && imageObj.url) {
                return imageObj.url;
            }
        }

        return null;
    },

    getSavedOutfitPieces(outfit) {
        if (!outfit || !outfit.outfit) {
            return '<li>Outfit details unavailable for this saved look.</li>';
        }

        const lines = [];
        const labeledItems = [
            ['Top', outfit.outfit.top],
            ['Bottom', outfit.outfit.bottom],
            ['Outerwear', outfit.outfit.outerwear],
            ['Footwear', outfit.outfit.footwear]
        ];

        labeledItems.forEach(([label, value]) => {
            if (value && value !== 'None needed') {
                lines.push(`<li><strong>${label}:</strong> ${value}</li>`);
            }
        });

        if (Array.isArray(outfit.outfit.accessories) && outfit.outfit.accessories.length > 0) {
            lines.push(`<li><strong>Accessories:</strong> ${outfit.outfit.accessories.join(', ')}</li>`);
        }

        if (lines.length === 0) {
            return '<li>Outfit details unavailable for this saved look.</li>';
        }

        return lines.join('');
    },

    formatSavedDate(dateString) {
        if (!dateString) return '';
        const date = new Date(dateString);
        if (Number.isNaN(date.getTime())) return '';
        return date.toLocaleString([], {
            month: 'short',
            day: 'numeric',
            year: 'numeric'
        });
    },

    openSavedOutfit(outfitId) {
        const outfit = this.savedOutfits.find(item => item._id === outfitId);
        if (!outfit) return;

        const preview = document.getElementById('savedOutfitPreview');
        const subtitle = document.getElementById('savedPreviewSubtitle');
        const detailGrid = document.getElementById('savedPreviewGrid');
        const paletteGrid = document.getElementById('savedPaletteGrid');

        subtitle.textContent = `${outfit.location} • ${outfit.weather?.temperature ?? '-'}° • ${this.formatSavedDate(outfit.created_at)}`;
        detailGrid.innerHTML = '';
        paletteGrid.innerHTML = '';

        const details = [
            ['Top', outfit.outfit?.top],
            ['Bottom', outfit.outfit?.bottom],
            ['Outerwear', outfit.outfit?.outerwear && outfit.outfit?.outerwear !== 'None needed' ? outfit.outfit.outerwear : 'None needed'],
            ['Footwear', outfit.outfit?.footwear],
            ['Accessories', Array.isArray(outfit.outfit?.accessories) && outfit.outfit.accessories.length > 0 ? outfit.outfit.accessories.join(', ') : 'None'],
            ['Mood', outfit.mood || '-'],
            ['Style', outfit.style_preference || '-'],
            ['Weather', outfit.weather?.description || '-']
        ];

        details.forEach(([label, value]) => {
            const block = document.createElement('div');
            block.className = 'saved-preview-item';
            block.innerHTML = `
                <div class="saved-preview-item-label">${label}</div>
                <div class="saved-preview-item-value">${value || '-'}</div>
            `;
            detailGrid.appendChild(block);
        });

        (outfit.color_palette || []).forEach(color => {
            const swatch = document.createElement('div');
            swatch.className = 'color-swatch';
            swatch.style.backgroundColor = this.getColorHex(color);
            swatch.textContent = color;
            paletteGrid.appendChild(swatch);
        });

        if (!outfit.color_palette || outfit.color_palette.length === 0) {
            paletteGrid.innerHTML = '<p style="color: var(--text-secondary);">No saved palette for this outfit.</p>';
        }

        document.querySelectorAll('.saved-outfit-card').forEach(card => {
            card.classList.remove('active');
        });
        const activeCard = document.querySelector(`[data-outfit-id="${outfitId}"]`);
        if (activeCard) activeCard.classList.add('active');

        preview.style.display = 'block';
        preview.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    },
    
    displaySavedOutfits(outfits = []) {
        const grid = document.getElementById('savedOutfitsGrid');
        grid.innerHTML = '';
        document.getElementById('savedOutfitPreview').style.display = 'none';
        
        if (outfits.length === 0) {
            grid.innerHTML = '<p style="text-align: center; color: var(--text-secondary); grid-column: 1 / -1;">No saved outfits yet. Start creating recommendations!</p>';
            return;
        }
        
        outfits.forEach(outfit => {
            const card = document.createElement('div');
            card.className = 'saved-outfit-card';
            card.dataset.outfitId = outfit._id;
            card.onclick = () => this.openSavedOutfit(outfit._id);
            const coverImage = this.getSavedOutfitCoverImage(outfit);
            
            card.innerHTML = `
                <div class="saved-outfit-image">
                    ${coverImage
                        ? `<img src="${coverImage}" alt="Saved outfit item image" loading="lazy">`
                        : `<span class="saved-temp-fallback">${outfit.weather.temperature}°</span>`
                    }
                </div>
                <div class="saved-outfit-info">
                    <div class="saved-outfit-location">${outfit.location}</div>
                    <div class="saved-outfit-temp">${outfit.weather.description}</div>
                    <div class="saved-outfit-meta">
                        <span class="meta-tag">${outfit.style_preference}</span>
                        <span class="meta-tag">${outfit.color_preference}</span>
                        <span class="meta-tag">${outfit.mood}</span>
                    </div>
                    <div class="saved-outfit-pieces">
                        <div class="saved-outfit-pieces-title">Saved look</div>
                        <ul class="saved-outfit-pieces-list">
                            ${this.getSavedOutfitPieces(outfit)}
                        </ul>
                    </div>
                </div>
                <div class="delete-outfit" onclick="event.stopPropagation(); app.deleteOutfit('${outfit._id}')">×</div>
            `;
            
            grid.appendChild(card);
        });
    },
    
    async deleteOutfit(outfitId) {
        if (!confirm('Delete this outfit?')) return;
        
        try {
            const response = await fetch(`${API_BASE_URL}/outfits/${outfitId}`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${this.token}` }
            });
            
            if (response.ok) {
                this.showToast('Outfit deleted');
                this.loadProfile(); // Reload
            }
        } catch (error) {
            this.showToast('Failed to delete outfit', 'error');
        }
    },
    
    // Toast notification
    showToast(message, type = 'success') {
        const toast = document.getElementById('toast');
        toast.textContent = message;
        toast.className = `toast ${type} active`;
        
        setTimeout(() => {
            toast.classList.remove('active');
        }, 3000);
    }
};

// Initialize app when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    app.init();
});
