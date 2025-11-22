
// Initialize LocalStorage Keys
const USERS_KEY = 'socialhub_users';
const POSTS_KEY = 'socialhub_posts';
const CURRENT_USER_KEY = 'socialhub_current_user';

// ========================================
// UTILITY FUNCTIONS
// ========================================

// Show Toast Notification
function showToast(message, type = 'success') {
    const toast = document.getElementById('toast');
    const toastMessage = document.getElementById('toastMessage');
    
    toast.className = `fixed top-20 right-4 px-6 py-3 rounded-lg shadow-lg transform transition-transform duration-300 z-50 ${
        type === 'success' ? 'bg-green-500' : 'bg-red-500'
    } text-white`;
    
    toastMessage.textContent = message;
    toast.classList.add('show');
    toast.style.transform = 'translateX(0)';
    
    setTimeout(() => {
        toast.style.transform = 'translateX(400px)';
    }, 3000);
}

// Get Data from LocalStorage
function getData(key) {
    const data = localStorage.getItem(key);
    return data ? JSON.parse(data) : [];
}

// Save Data to LocalStorage
function saveData(key, data) {
    localStorage.setItem(key, JSON.stringify(data));
}

// Get Current User
function getCurrentUser() {
    const userEmail = localStorage.getItem(CURRENT_USER_KEY);
    if (!userEmail) return null;
    
    const users = getData(USERS_KEY);
    return users.find(user => user.email === userEmail);
}

// Generate Unique ID
function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

// Format Date
function formatDate(timestamp) {
    const date = new Date(timestamp);
    const now = new Date();
    const diff = now - date;
    
    const seconds = Math.floor(diff / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);
    
    if (seconds < 60) return 'Just now';
    if (minutes < 60) return `${minutes} minute${minutes > 1 ? 's' : ''} ago`;
    if (hours < 24) return `${hours} hour${hours > 1 ? 's' : ''} ago`;
    if (days < 7) return `${days} day${days > 1 ? 's' : ''} ago`;
    
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

// Get User Initials
function getUserInitials(name) {
    const names = name.split(' ');
    return names.map(n => n[0]).join('').toUpperCase().substr(0, 2);
}

// ========================================
// AUTHENTICATION FUNCTIONS
// ========================================

// Sign Up
function signUp(name, email, password) {
    const users = getData(USERS_KEY);
    
    // Check if user already exists
    if (users.some(user => user.email === email)) {
        showToast('Email already registered!', 'error');
        return false;
    }
    
    // Create new user
    const newUser = {
        id: generateId(),
        name: name,
        email: email,
        password: password, // In production, this should be hashed
        createdAt: Date.now()
    };
    
    users.push(newUser);
    saveData(USERS_KEY, users);
    showToast('Account created successfully!');
    return true;
}

// Login
function login(email, password) {
    const users = getData(USERS_KEY);
    const user = users.find(u => u.email === email && u.password === password);
    
    if (user) {
        localStorage.setItem(CURRENT_USER_KEY, email);
        showToast(`Welcome back, ${user.name}!`);
        return true;
    }
    
    showToast('Invalid email or password!', 'error');
    return false;
}

// Logout
function logout() {
    localStorage.removeItem(CURRENT_USER_KEY);
    showToast('Logged out successfully!');
    showAuthSection();
}

// Reset Password
function resetPassword(email, newPassword) {
    const users = getData(USERS_KEY);
    const userIndex = users.findIndex(u => u.email === email);
    
    if (userIndex === -1) {
        showToast('Email not found!', 'error');
        return false;
    }
    
    users[userIndex].password = newPassword;
    saveData(USERS_KEY, users);
    showToast('Password reset successfully!');
    return true;
}

// ========================================
// POST FUNCTIONS
// ========================================

// Create Post
function createPost(content, imageData = null) {
    const currentUser = getCurrentUser();
    if (!currentUser) return;
    
    const posts = getData(POSTS_KEY);
    
    const newPost = {
        id: generateId(),
        userId: currentUser.id,
        userName: currentUser.name,
        content: content,
        image: imageData,
        likes: [],
        comments: [],
        timestamp: Date.now()
    };
    
    posts.unshift(newPost);
    saveData(POSTS_KEY, posts);
    showToast('Post created successfully!');
    renderPosts();
}

// Delete Post
function deletePost(postId) {
    if (!confirm('Are you sure you want to delete this post?')) return;
    
    let posts = getData(POSTS_KEY);
    posts = posts.filter(post => post.id !== postId);
    saveData(POSTS_KEY, posts);
    showToast('Post deleted successfully!');
    renderPosts();
}

// Like/Unlike Post
function toggleLike(postId) {
    const currentUser = getCurrentUser();
    if (!currentUser) return;
    
    const posts = getData(POSTS_KEY);
    const post = posts.find(p => p.id === postId);
    
    if (!post) return;
    
    const likeIndex = post.likes.indexOf(currentUser.id);
    
    if (likeIndex > -1) {
        post.likes.splice(likeIndex, 1);
    } else {
        post.likes.push(currentUser.id);
    }
    
    saveData(POSTS_KEY, posts);
    renderPosts();
}

// Add Comment
function addComment(postId, commentText) {
    const currentUser = getCurrentUser();
    if (!currentUser) return;
    
    const posts = getData(POSTS_KEY);
    const post = posts.find(p => p.id === postId);
    
    if (!post) return;
    
    const newComment = {
        id: generateId(),
        userId: currentUser.id,
        userName: currentUser.name,
        text: commentText,
        timestamp: Date.now()
    };
    
    post.comments.push(newComment);
    saveData(POSTS_KEY, posts);
    renderPosts();
}

// Delete Comment
function deleteComment(postId, commentId) {
    const posts = getData(POSTS_KEY);
    const post = posts.find(p => p.id === postId);
    
    if (!post) return;
    
    post.comments = post.comments.filter(c => c.id !== commentId);
    saveData(POSTS_KEY, posts);
    renderPosts();
}

// ========================================
// RENDER FUNCTIONS
// ========================================

// Render Posts
function renderPosts(postsToRender = null) {
    const postsFeed = document.getElementById('postsFeed');
    const emptyState = document.getElementById('emptyState');
    const postCount = document.getElementById('postCount');
    const currentUser = getCurrentUser();
    
    let posts = postsToRender || getData(POSTS_KEY);
    
    // Apply sorting
    const sortFilter = document.getElementById('sortFilter').value;
    posts = sortPosts(posts, sortFilter);
    
    postCount.textContent = posts.length;
    
    if (posts.length === 0) {
        postsFeed.innerHTML = '';
        emptyState.classList.remove('hidden');
        return;
    }
    
    emptyState.classList.add('hidden');
    
    postsFeed.innerHTML = posts.map(post => {
        const isLiked = post.likes.includes(currentUser.id);
        const canDelete = post.userId === currentUser.id;
        
        return `
            <div class="post-card bg-white rounded-2xl shadow-lg p-6">
                <!-- Post Header -->
                <div class="flex items-center justify-between mb-4">
                    <div class="flex items-center space-x-3">
                        <div class="avatar">${getUserInitials(post.userName)}</div>
                        <div>
                            <h4 class="font-bold text-gray-800">${post.userName}</h4>
                            <p class="text-sm text-gray-500">${formatDate(post.timestamp)}</p>
                        </div>
                    </div>
                    
                    ${canDelete ? `
                        <button onclick="deletePost('${post.id}')" class="delete-btn text-red-500 hover:text-red-700 transition">
                            <i class="fas fa-trash-alt"></i>
                        </button>
                    ` : ''}
                </div>
                
                <!-- Post Content -->
                <div class="mb-4">
                    <p class="text-gray-800 text-lg whitespace-pre-wrap">${post.content}</p>
                </div>
                
                <!-- Post Image -->
                ${post.image ? `
                    <div class="mb-4">
                        <img src="${post.image}" alt="Post image" class="post-image">
                    </div>
                ` : ''}
                
                <!-- Post Stats -->
                <div class="flex items-center justify-between py-3 border-t border-b border-gray-200 mb-3">
                    <span class="text-gray-600 text-sm">
                        <i class="fas fa-heart text-red-500"></i> ${post.likes.length} ${post.likes.length === 1 ? 'Like' : 'Likes'}
                    </span>
                    <span class="text-gray-600 text-sm">
                        <i class="fas fa-comment text-blue-500"></i> ${post.comments.length} ${post.comments.length === 1 ? 'Comment' : 'Comments'}
                    </span>
                </div>
                
                <!-- Action Buttons -->
                <div class="flex space-x-4 mb-4">
                    <button onclick="toggleLike('${post.id}')" class="like-btn flex-1 py-2 rounded-lg transition ${
                        isLiked ? 'bg-red-100 text-red-600' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }">
                        <i class="fas fa-heart ${isLiked ? '' : 'far'}"></i> ${isLiked ? 'Liked' : 'Like'}
                    </button>
                    <button onclick="toggleComments('${post.id}')" class="flex-1 py-2 rounded-lg bg-gray-100 text-gray-700 hover:bg-gray-200 transition">
                        <i class="fas fa-comment"></i> Comment
                    </button>
                </div>
                
                <!-- Comments Section -->
                <div id="comments-${post.id}" class="hidden">
                    <!-- Add Comment -->
                    <div class="comment-input-wrapper mb-4">
                        <form onsubmit="handleCommentSubmit(event, '${post.id}')" class="flex space-x-2">
                            <input type="text" id="comment-input-${post.id}" placeholder="Write a comment..." required
                                   class="flex-1 px-4 py-2 rounded-lg border border-gray-300 focus:outline-none focus:border-blue-500">
                            <button type="submit" class="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition">
                                <i class="fas fa-paper-plane"></i>
                            </button>
                        </form>
                    </div>
                    
                    <!-- Comments List -->
                    <div class="space-y-3">
                        ${post.comments.map(comment => `
                            <div class="comment bg-gray-50 rounded-lg p-3 flex items-start space-x-3">
                                <div class="avatar" style="width: 36px; height: 36px; font-size: 14px;">
                                    ${getUserInitials(comment.userName)}
                                </div>
                                <div class="flex-1">
                                    <div class="flex items-center justify-between">
                                        <h5 class="font-bold text-gray-800 text-sm">${comment.userName}</h5>
                                        ${comment.userId === currentUser.id ? `
                                            <button onclick="deleteComment('${post.id}', '${comment.id}')" class="text-red-500 hover:text-red-700 text-xs">
                                                <i class="fas fa-trash-alt"></i>
                                            </button>
                                        ` : ''}
                                    </div>
                                    <p class="text-gray-700 text-sm mt-1">${comment.text}</p>
                                    <p class="text-gray-500 text-xs mt-1">${formatDate(comment.timestamp)}</p>
                                </div>
                            </div>
                        `).join('')}
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

// Toggle Comments Section
function toggleComments(postId) {
    const commentsSection = document.getElementById(`comments-${postId}`);
    const commentInput = document.getElementById(`comment-input-${postId}`);
    
    commentsSection.classList.toggle('hidden');
    
    if (!commentsSection.classList.contains('hidden')) {
        commentInput.focus();
    }
}

// Handle Comment Submit
function handleCommentSubmit(event, postId) {
    event.preventDefault();
    const commentInput = document.getElementById(`comment-input-${postId}`);
    const commentText = commentInput.value.trim();
    
    if (commentText) {
        addComment(postId, commentText);
        commentInput.value = '';
    }
}

// Sort Posts
function sortPosts(posts, sortType) {
    const sortedPosts = [...posts];
    
    switch(sortType) {
        case 'latest':
            return sortedPosts.sort((a, b) => b.timestamp - a.timestamp);
        case 'oldest':
            return sortedPosts.sort((a, b) => a.timestamp - b.timestamp);
        case 'mostLiked':
            return sortedPosts.sort((a, b) => b.likes.length - a.likes.length);
        default:
            return sortedPosts;
    }
}

// Search Posts
function searchPosts(query) {
    const posts = getData(POSTS_KEY);
    const lowerQuery = query.toLowerCase();
    
    const filteredPosts = posts.filter(post => 
        post.content.toLowerCase().includes(lowerQuery) ||
        post.userName.toLowerCase().includes(lowerQuery)
    );
    
    renderPosts(filteredPosts);
}

// ========================================
// UI FUNCTIONS
// ========================================

// Show Auth Section
function showAuthSection() {
    document.getElementById('authSection').classList.remove('hidden');
    document.getElementById('mainApp').classList.add('hidden');
    document.getElementById('navbar').classList.add('hidden');
}

// Show Main App
function showMainApp() {
    const currentUser = getCurrentUser();
    if (!currentUser) {
        showAuthSection();
        return;
    }
    
    document.getElementById('authSection').classList.add('hidden');
    document.getElementById('mainApp').classList.remove('hidden');
    document.getElementById('navbar').classList.remove('hidden');
    document.getElementById('userNameDisplay').textContent = currentUser.name;
    renderPosts();
}

// ========================================
// EVENT LISTENERS
// ========================================

document.addEventListener('DOMContentLoaded', () => {
    
    // Check if user is logged in
    const currentUser = getCurrentUser();
    if (currentUser) {
        showMainApp();
    } else {
        showAuthSection();
    }
    
    // ========================================
    // AUTH FORM HANDLERS
    // ========================================
    
    // Show Signup Form
    document.getElementById('showSignup').addEventListener('click', (e) => {
        e.preventDefault();
        document.getElementById('loginForm').classList.add('hidden');
        document.getElementById('signupForm').classList.remove('hidden');
    });
    
    // Show Login Form
    document.getElementById('showLogin').addEventListener('click', (e) => {
        e.preventDefault();
        document.getElementById('signupForm').classList.add('hidden');
        document.getElementById('loginForm').classList.remove('hidden');
    });
    
    // Show Forgot Password Form
    document.getElementById('showForgotPassword').addEventListener('click', (e) => {
        e.preventDefault();
        document.getElementById('loginForm').classList.add('hidden');
        document.getElementById('forgotPasswordForm').classList.remove('hidden');
    });
    
    // Back to Login
    document.getElementById('backToLogin').addEventListener('click', (e) => {
        e.preventDefault();
        document.getElementById('forgotPasswordForm').classList.add('hidden');
        document.getElementById('loginForm').classList.remove('hidden');
    });
    
    // Login Form Submit
    document.getElementById('loginFormElement').addEventListener('submit', (e) => {
        e.preventDefault();
        const email = document.getElementById('loginEmail').value;
        const password = document.getElementById('loginPassword').value;
        
        if (login(email, password)) {
            showMainApp();
        }
    });
    
    // Signup Form Submit
    document.getElementById('signupFormElement').addEventListener('submit', (e) => {
        e.preventDefault();
        const name = document.getElementById('signupName').value;
        const email = document.getElementById('signupEmail').value;
        const password = document.getElementById('signupPassword').value;
        const confirmPassword = document.getElementById('signupConfirmPassword').value;
        
        if (password !== confirmPassword) {
            showToast('Passwords do not match!', 'error');
            return;
        }
        
        if (signUp(name, email, password)) {
            setTimeout(() => {
                document.getElementById('signupForm').classList.add('hidden');
                document.getElementById('loginForm').classList.remove('hidden');
            }, 1500);
        }
    });
    
    // Forgot Password Form Submit
    document.getElementById('forgotPasswordFormElement').addEventListener('submit', (e) => {
        e.preventDefault();
        const email = document.getElementById('forgotEmail').value;
        const resetSection = document.getElementById('resetPasswordSection');
        
        if (resetSection.classList.contains('hidden')) {
            // Check if email exists
            const users = getData(USERS_KEY);
            if (users.some(u => u.email === email)) {
                resetSection.classList.remove('hidden');
                showToast('Email verified! Enter your new password.');
            } else {
                showToast('Email not found!', 'error');
            }
        } else {
            // Reset password
            const newPassword = document.getElementById('newPassword').value;
            const confirmNewPassword = document.getElementById('confirmNewPassword').value;
            
            if (newPassword !== confirmNewPassword) {
                showToast('Passwords do not match!', 'error');
                return;
            }
            
            if (resetPassword(email, newPassword)) {
                setTimeout(() => {
                    document.getElementById('forgotPasswordForm').classList.add('hidden');
                    document.getElementById('loginForm').classList.remove('hidden');
                    resetSection.classList.add('hidden');
                }, 1500);
            }
        }
    });
    
    // ========================================
    // MAIN APP HANDLERS
    // ========================================
    
    // Logout Button
    document.getElementById('logoutBtn').addEventListener('click', logout);
    
    // Create Post Form
    let selectedImageData = null;
    
    document.getElementById('postImage').addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (event) => {
                selectedImageData = event.target.result;
                document.getElementById('imageFileName').textContent = file.name;
            };
            reader.readAsDataURL(file);
        }
    });
    
    document.getElementById('createPostForm').addEventListener('submit', (e) => {
        e.preventDefault();
        const content = document.getElementById('postContent').value.trim();
        
        if (content) {
            createPost(content, selectedImageData);
            document.getElementById('postContent').value = '';
            document.getElementById('postImage').value = '';
            document.getElementById('imageFileName').textContent = '';
            selectedImageData = null;
        }
    });
    
    // Sort Filter
    document.getElementById('sortFilter').addEventListener('change', () => {
        renderPosts();
    });
    
    // Search Functionality
    document.getElementById('searchInput').addEventListener('input', (e) => {
        const query = e.target.value.trim();
        if (query) {
            searchPosts(query);
        } else {
            renderPosts();
        }
    });
    
    document.getElementById('searchInputMobile').addEventListener('input', (e) => {
        const query = e.target.value.trim();
        if (query) {
            searchPosts(query);
        } else {
            renderPosts();
        }
    });
    
});


