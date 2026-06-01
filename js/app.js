/**
 * PROJECT X — Main Application Logic (Part 1: Core + Sidebar + Stories)
 */

const App = {
  state: {
    activeTab: 'chats',
    activeChat: null,
    activeChatType: null,
    searchQuery: '',
    emojiPickerOpen: false,
    rightPanelOpen: false,
    composing: 'dm',
    composeSelected: [],
    storyGradient: STORY_GRADIENTS[0],
    storyType: 'text',
  },

  init() {
    this.renderStories();
    this.renderChatList();
    this.renderGroupList();
    this.renderChannelList();
    this.renderContacts();
    this.renderSettings();
    this.bindEvents();
    this.startSimulations();
  },

  // ═══════ STORIES ═══════
  renderStories() {
    const list = document.getElementById('stories-list');
    list.innerHTML = STORIES.map(s => `
      <div class="story-item ${s.seen ? 'seen' : ''}" data-user-id="${s.userId}">
        <div class="story-avatar-wrapper ${s.seen ? 'seen' : ''}">
          <div class="story-avatar" style="background:${s.user.avatar}">${s.user.name.charAt(0)}</div>
        </div>
        <span class="story-name">${s.user.name.split(' ')[0]}</span>
      </div>
    `).join('');

    list.querySelectorAll('.story-item').forEach(el => {
      el.addEventListener('click', () => this.openStory(el.dataset.userId));
    });

    document.getElementById('story-add-btn').addEventListener('click', () => {
      document.getElementById('create-story-modal').style.display = 'flex';
    });
  },

  openStory(userId) {
    const story = STORIES.find(s => s.userId === userId);
    if (!story) return;
    story.seen = true;
    this.currentStory = { story, index: 0 };
    const viewer = document.getElementById('story-viewer');
    viewer.style.display = 'flex';
    this.showStoryItem(0);
    this.renderStories();
  },

  showStoryItem(idx) {
    const { story } = this.currentStory;
    if (idx < 0 || idx >= story.items.length) { this.closeStory(); return; }
    this.currentStory.index = idx;
    const item = story.items[idx];
    document.getElementById('story-viewer-avatar').style.background = story.user.avatar;
    document.getElementById('story-viewer-avatar').textContent = story.user.name.charAt(0);
    document.getElementById('story-viewer-name').textContent = story.user.name;
    document.getElementById('story-viewer-time').textContent = timeAgo(item.timestamp);
    const content = document.getElementById('story-viewer-content');
    content.style.background = item.gradient || '#1a1a2e';
    content.innerHTML = `<div class="story-text-display">${item.text}</div>`;
    // Progress bar
    const bar = document.getElementById('story-progress-bar');
    bar.innerHTML = story.items.map((_, i) => `<div class="story-prog-seg ${i < idx ? 'done' : i === idx ? 'active' : ''}"><div class="story-prog-fill"></div></div>`).join('');
    // Auto advance
    clearTimeout(this.storyTimer);
    this.storyTimer = setTimeout(() => this.showStoryItem(idx + 1), 5000);
  },

  closeStory() {
    clearTimeout(this.storyTimer);
    document.getElementById('story-viewer').style.display = 'none';
  },

  // ═══════ CHAT LIST ═══════
  renderChatList() {
    const list = document.getElementById('chat-list');
    const sorted = [...CHATS].sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) || b.lastMessage.timestamp - a.lastMessage.timestamp);
    list.innerHTML = sorted.map(c => this.chatItemHTML(c, 'dm')).join('');
    list.querySelectorAll('.chat-item').forEach(el => {
      el.addEventListener('click', () => this.openChat(el.dataset.chatId, 'dm'));
      el.addEventListener('contextmenu', e => { e.preventDefault(); this.showContextMenu(e, el.dataset.chatId, 'dm'); });
    });
  },

  renderGroupList() {
    const list = document.getElementById('group-list');
    list.innerHTML = GROUPS.map(g => this.chatItemHTML(g, 'group')).join('');
    list.querySelectorAll('.chat-item').forEach(el => {
      el.addEventListener('click', () => this.openChat(el.dataset.chatId, 'group'));
    });
  },

  renderChannelList() {
    const list = document.getElementById('channel-list');
    list.innerHTML = CHANNELS.map(ch => this.chatItemHTML(ch, 'channel')).join('');
    list.querySelectorAll('.chat-item').forEach(el => {
      el.addEventListener('click', () => this.openChat(el.dataset.chatId, 'channel'));
    });
  },

  chatItemHTML(chat, type) {
    const isGC = type === 'group' || type === 'channel';
    const name = isGC ? chat.name : chat.contact.name;
    const avatar = isGC ? chat.avatar : chat.contact.avatar;
    const initial = name.charAt(0);
    const lastMsg = chat.lastMessage;
    const msgPreview = lastMsg ? (lastMsg.senderId === CURRENT_USER.id ? '<span class="msg-you">You: </span>' : (isGC && lastMsg.senderName ? `<span class="msg-sender">${lastMsg.senderName.split(' ')[0]}: </span>` : '')) + lastMsg.text : '';
    const time = lastMsg ? formatTime(lastMsg.timestamp) : '';
    const status = !isGC && lastMsg && lastMsg.senderId === CURRENT_USER.id ? `<span class="msg-status ${lastMsg.status}">` + (lastMsg.status === 'read' ? '✓✓' : lastMsg.status === 'delivered' ? '✓✓' : '✓') + '</span>' : '';
    const online = type === 'dm' && chat.contact.status === 'online' ? '<div class="online-dot"></div>' : '';
    return `
      <div class="chat-item ${chat.pinned ? 'pinned' : ''} ${this.state.activeChat === chat.id ? 'active' : ''}" data-chat-id="${chat.id}">
        <div class="chat-avatar" style="background:${avatar}">${initial}${online}</div>
        <div class="chat-info">
          <div class="chat-info-top">
            <span class="chat-name">${chat.pinned ? '<svg class="pin-icon" viewBox="0 0 24 24" fill="currentColor" width="12" height="12"><path d="M16 12V4h1V2H7v2h1v8l-2 2v2h5.2v6h1.6v-6H18v-2l-2-2z"/></svg>' : ''}${name}</span>
            <span class="chat-time">${time}</span>
          </div>
          <div class="chat-info-bottom">
            <span class="chat-preview">${status}${msgPreview}</span>
            ${chat.unread ? `<span class="unread-badge">${chat.unread}</span>` : ''}
            ${chat.muted ? '<span class="muted-icon">🔇</span>' : ''}
          </div>
        </div>
      </div>`;
  },

  // ═══════ CONTACTS ═══════
  renderContacts() {
    const list = document.getElementById('contact-list');
    list.innerHTML = CONTACTS.map(c => `
      <div class="contact-item" data-contact-id="${c.id}">
        <div class="contact-avatar" style="background:${c.avatar}">
          ${c.name.charAt(0)}
          ${c.status === 'online' ? '<div class="online-dot"></div>' : ''}
        </div>
        <div class="contact-info">
          <span class="contact-name">${c.name}</span>
          <span class="contact-status ${c.status}">${c.status === 'online' ? 'online' : 'last seen ' + timeAgo(c.lastSeen)}</span>
        </div>
      </div>
    `).join('');
    list.querySelectorAll('.contact-item').forEach(el => {
      el.addEventListener('click', () => {
        const cid = el.dataset.contactId;
        const existing = CHATS.find(ch => ch.contact && ch.contact.id === cid);
        if (existing) { this.openChat(existing.id, 'dm'); }
        else { this.createDMChat(cid); }
      });
    });
  },

  createDMChat(contactId) {
    const contact = CONTACTS.find(c => c.id === contactId);
    if (!contact) return;
    const chat = { id: `chat_${contactId}`, type: 'dm', contact, messages: [], lastMessage: null, unread: 0, pinned: false, muted: false, archived: false };
    CHATS.push(chat);
    this.renderChatList();
    this.openChat(chat.id, 'dm');
    this.switchTab('chats');
  },

  // ═══════ SETTINGS ═══════
  renderSettings() {
    const panel = document.getElementById('settings-panel');
    panel.innerHTML = `<div class="settings-profile">
      <div class="settings-avatar" style="background:${CURRENT_USER.avatar}">${CURRENT_USER.name.charAt(0)}</div>
      <h3>${CURRENT_USER.name}</h3>
      <p>${CURRENT_USER.username}</p>
    </div>` + SETTINGS_CONFIG.map(section => `
      <div class="settings-section">
        <h4 class="settings-section-title">${section.section}</h4>
        ${section.items.map(item => `
          <div class="settings-item" data-setting-id="${item.id}">
            <span class="settings-icon">${item.icon}</span>
            <div class="settings-item-info">
              <span class="settings-label">${item.label}</span>
              ${item.value !== undefined ? `<span class="settings-value">${typeof item.value === 'boolean' ? '' : item.value}</span>` : ''}
            </div>
            ${item.type === 'toggle' ? `<label class="toggle-switch"><input type="checkbox" ${item.value ? 'checked' : ''} data-setting="${item.id}"><span class="toggle-slider"></span></label>` : ''}
            ${item.type === 'action' || item.type === 'select' || item.type === 'info' ? '<svg class="chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 18 15 12 9 6"/></svg>' : ''}
          </div>
        `).join('')}
      </div>
    `).join('');
  },

  // ═══════ OPEN CHAT ═══════
  openChat(chatId, type) {
    this.state.activeChat = chatId;
    this.state.activeChatType = type;
    const chat = SupaDB.findChat(chatId, type);
    if (!chat) return;

    chat.unread = 0;

    document.getElementById('empty-state').style.display = 'none';
    document.getElementById('active-chat').style.display = 'flex';

    const isGC = type === 'group' || type === 'channel';
    const name = isGC ? chat.name : chat.contact.name;
    const avatar = isGC ? chat.avatar : chat.contact.avatar;
    const initial = name.charAt(0);

    document.getElementById('chat-header-name').textContent = name;
    const avatarEl = document.getElementById('chat-header-avatar');
    avatarEl.style.background = avatar;
    avatarEl.textContent = initial;

    const statusEl = document.getElementById('chat-header-status');
    if (type === 'dm') {
      statusEl.textContent = chat.contact.status === 'online' ? 'online' : 'last seen ' + timeAgo(chat.contact.lastSeen);
      statusEl.className = 'chat-status ' + chat.contact.status;
    } else if (type === 'group') {
      statusEl.textContent = chat.memberCount + ' members';
      statusEl.className = 'chat-status';
    } else {
      statusEl.textContent = (chat.subscriberCount || 0).toLocaleString() + ' subscribers';
      statusEl.className = 'chat-status';
    }

    // Hide input for channels (only owner can post)
    const inputArea = document.getElementById('message-input-area');
    inputArea.style.display = type === 'channel' ? 'none' : 'flex';

    this.renderMessages(chat);
    this.refreshLists();
  },

  renderMessages(chat) {
    const container = document.getElementById('messages-inner');
    const msgs = chat.messages;
    let html = '';
    let lastDate = '';

    for (const msg of msgs) {
      const d = new Date(msg.timestamp).toLocaleDateString();
      if (d !== lastDate) {
        html += `<div class="message-date-divider"><span>${d === new Date().toLocaleDateString() ? 'Today' : d}</span></div>`;
        lastDate = d;
      }
      const isSelf = msg.senderId === (SupaDB.currentUser || CURRENT_USER).id;
      const isGC = chat.type === 'group' || chat.type === 'channel';
      const sender = !isSelf && isGC ? CONTACTS.find(c => c.id === msg.senderId) : null;

      html += `<div class="message ${isSelf ? 'sent' : 'received'}" data-msg-id="${msg.id}">
        ${sender ? `<div class="msg-sender-avatar" style="background:${sender.avatar}">${sender.name.charAt(0)}</div>` : ''}
        <div class="message-bubble ${isSelf ? 'sent' : 'received'}">
          ${sender ? `<span class="msg-sender-name" style="color:${sender.avatar.includes('#667eea') ? '#667eea' : sender.avatar.includes('#f093fb') ? '#f093fb' : sender.avatar.includes('#4facfe') ? '#4facfe' : '#43e97b'}">${sender.name}</span>` : ''}
          ${msg.replyTo ? `<div class="msg-reply-preview">↩ Reply</div>` : ''}
          <span class="msg-text">${this.formatMessageText(msg.text)}</span>
          <div class="msg-meta">
            <span class="msg-time">${formatTime(msg.timestamp)}</span>
            ${isSelf ? `<span class="msg-check ${msg.status}">${msg.status === 'read' ? '✓✓' : '✓'}</span>` : ''}
          </div>
          ${msg.reactions.length ? `<div class="msg-reactions">${msg.reactions.map(r => `<span class="reaction">${r}</span>`).join('')}</div>` : ''}
        </div>
      </div>`;
    }
    container.innerHTML = html;
    container.parentElement.scrollTop = container.parentElement.scrollHeight;

    // Bind message context menus
    container.querySelectorAll('.message').forEach(el => {
      el.addEventListener('contextmenu', e => {
        e.preventDefault();
        this.showMessageContextMenu(e, el.dataset.msgId);
      });
      // Double-click to react
      el.addEventListener('dblclick', () => {
        const chatObj = SupaDB.findChat(this.state.activeChat, this.state.activeChatType);
        if (chatObj) SupaDB.addReaction(chatObj.id, this.state.activeChatType, el.dataset.msgId, '❤️');
        this.renderMessages(chatObj);
      });
    });
  },

  formatMessageText(text) {
    // Bold **text**, italic *text*, code `text`, links
    return text
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.+?)\*/g, '<em>$1</em>')
      .replace(/`(.+?)`/g, '<code>$1</code>')
      .replace(/(https?:\/\/[^\s]+)/g, '<a href="$1" target="_blank" rel="noopener">$1</a>');
  },

  sendMessage() {
    const input = document.getElementById('message-input');
    const text = input.value.trim();
    if (!text || !this.state.activeChat) return;

    const msg = SupaDB.sendMessage(this.state.activeChat, this.state.activeChatType, text);

    input.value = '';
    input.style.height = 'auto';

    const chat = SupaDB.findChat(this.state.activeChat, this.state.activeChatType);
    if (chat) {
      this.renderMessages(chat);
      webglEngine.burst(window.innerWidth * 0.7, window.innerHeight * 0.5);
    }
    this.refreshLists();

    // Simulate reply for DMs
    if (this.state.activeChatType === 'dm') {
      this.simulateTyping(chat);
    }
  },

  simulateTyping(chat) {
    if (!chat || !chat.contact) return;
    const indicator = document.getElementById('typing-indicator');
    const typingText = document.getElementById('typing-text');
    indicator.style.display = 'flex';
    typingText.textContent = chat.contact.name + ' is typing...';

    setTimeout(() => {
      indicator.style.display = 'none';
      const replies = ["That sounds great! 👍", "Interesting, tell me more", "I agree with that 💯", "Let me think about it 🤔", "Awesome! 🔥", "Sure, let's do it", "Haha nice one 😂", "Will check it out!", "Thanks for sharing ✨", "On it! 🚀"];
      const replyText = replies[Math.floor(Math.random() * replies.length)];
      const msg = { id: 'msg_' + Date.now(), senderId: chat.contact.id, text: replyText, timestamp: Date.now(), status: 'received', reactions: [], replyTo: null };
      chat.messages.push(msg);
      chat.lastMessage = msg;
      if (this.state.activeChat === chat.id) this.renderMessages(chat);
      this.refreshLists();
      this.showToast(chat.contact.name, replyText);
      webglEngine.burst(window.innerWidth * 0.3, window.innerHeight * 0.5);
    }, 1500 + Math.random() * 2000);
  },

  refreshLists() {
    this.renderChatList();
    this.renderGroupList();
    this.renderChannelList();
    this.updateBadges();
  },

  updateBadges() {
    const chatUnread = CHATS.reduce((s, c) => s + (c.unread || 0), 0);
    const groupUnread = GROUPS.reduce((s, g) => s + (g.unread || 0), 0);
    document.getElementById('chats-badge').textContent = chatUnread || '';
    document.getElementById('chats-badge').style.display = chatUnread ? 'flex' : 'none';
    document.getElementById('groups-badge').textContent = groupUnread || '';
    document.getElementById('groups-badge').style.display = groupUnread ? 'flex' : 'none';
  },

  // ═══════ TAB SWITCHING ═══════
  switchTab(tab) {
    this.state.activeTab = tab;
    document.querySelectorAll('.nav-tab').forEach(t => t.classList.toggle('active', t.dataset.tab === tab));
    document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
    const panels = { chats: 'chat-list', groups: 'group-list', channels: 'channel-list', contacts: 'contact-list', settings: 'settings-panel' };
    document.getElementById(panels[tab]).classList.add('active');
  },

  // ═══════ CONTEXT MENUS ═══════
  showContextMenu(e, chatId, type) {
    const chat = SupaDB.findChat(chatId, type);
    if (!chat) return;
    const items = [
      { label: chat.pinned ? '📌 Unpin' : '📌 Pin', action: () => { chat.pinned = !chat.pinned; this.refreshLists(); }},
      { label: chat.muted ? '🔔 Unmute' : '🔇 Mute', action: () => { chat.muted = !chat.muted; this.refreshLists(); }},
      { label: '📥 Archive', action: () => { chat.archived = true; this.refreshLists(); }},
      { label: '🗑️ Delete', action: () => { this.deleteChat(chatId, type); }, danger: true },
    ];
    this.renderContextMenu(e.clientX, e.clientY, items);
  },

  showMessageContextMenu(e, msgId) {
    const chat = SupaDB.findChat(this.state.activeChat, this.state.activeChatType);
    if (!chat) return;
    const msg = chat.messages.find(m => m.id === msgId);
    const isSelf = msg && msg.senderId === (SupaDB.currentUser || CURRENT_USER).id;
    const items = [
      { label: '↩️ Reply', action: () => this.replyToMessage(msgId) },
      { label: '📋 Copy', action: () => { navigator.clipboard.writeText(msg.text); this.showToast('Copied', 'Message copied to clipboard'); }},
      { label: '⭐ React', action: () => { SupaDB.addReaction(chat.id, this.state.activeChatType, msgId, '❤️'); this.renderMessages(chat); }},
      { label: '↗️ Forward', action: () => this.showToast('Forward', 'Select a chat to forward') },
    ];
    if (isSelf) {
      items.push({ label: '✏️ Edit', action: () => this.editMessage(msgId) });
      items.push({ label: '🗑️ Delete', action: () => { SupaDB.deleteMessage(chat.id, this.state.activeChatType, msgId); this.renderMessages(chat); }, danger: true });
    }
    this.renderContextMenu(e.clientX, e.clientY, items);
  },

  renderContextMenu(x, y, items) {
    const menu = document.getElementById('context-menu');
    const menuItems = document.getElementById('context-menu-items');
    menuItems.innerHTML = items.map(i => `<button class="context-item ${i.danger ? 'danger' : ''}">${i.label}</button>`).join('');
    menu.style.display = 'block';
    menu.style.left = Math.min(x, window.innerWidth - 200) + 'px';
    menu.style.top = Math.min(y, window.innerHeight - items.length * 42) + 'px';
    menuItems.querySelectorAll('.context-item').forEach((el, i) => {
      el.addEventListener('click', () => { items[i].action(); menu.style.display = 'none'; });
    });
  },

  replyToMessage(msgId) {
    const input = document.getElementById('message-input');
    input.focus();
    input.placeholder = '↩️ Replying...';
    this.state.replyTo = msgId;
  },

  editMessage(msgId) {
    const chat = SupaDB.findChat(this.state.activeChat, this.state.activeChatType);
    if (!chat) return;
    const msg = chat.messages.find(m => m.id === msgId);
    if (!msg) return;
    const input = document.getElementById('message-input');
    input.value = msg.text;
    input.focus();
    this.state.editingMsg = msgId;
  },

  deleteChat(chatId, type) {
    if (type === 'dm') { const i = CHATS.findIndex(c => c.id === chatId); if (i >= 0) CHATS.splice(i, 1); }
    else if (type === 'group') { const i = GROUPS.findIndex(g => g.id === chatId); if (i >= 0) GROUPS.splice(i, 1); }
    if (this.state.activeChat === chatId) { this.state.activeChat = null; document.getElementById('empty-state').style.display = 'flex'; document.getElementById('active-chat').style.display = 'none'; }
    this.refreshLists();
  },

  // ═══════ RIGHT PANEL (Profile Info) ═══════
  openRightPanel() {
    const chat = SupaDB.findChat(this.state.activeChat, this.state.activeChatType);
    if (!chat) return;
    const panel = document.getElementById('right-panel');
    const content = document.getElementById('right-panel-content');
    panel.style.display = 'flex';
    this.state.rightPanelOpen = true;

    if (this.state.activeChatType === 'dm') {
      const c = chat.contact;
      content.innerHTML = `
        <div class="profile-card">
          <div class="profile-avatar-lg" style="background:${c.avatar}">${c.name.charAt(0)}</div>
          <h2>${c.name}</h2>
          <p class="profile-username">${c.username}</p>
          <p class="profile-status ${c.status}">${c.status}</p>
        </div>
        <div class="profile-section"><h4>Bio</h4><p>${c.bio}</p></div>
        <div class="profile-section"><h4>Phone</h4><p>${c.phone}</p></div>
        <div class="profile-section"><h4>Username</h4><p>${c.username}</p></div>
        <div class="profile-actions">
          <button class="profile-action-btn" onclick="App.showToast('Notification','Notifications toggled')">🔔 Notifications</button>
          <button class="profile-action-btn" onclick="App.showToast('Blocked','User block toggled')">🚫 Block User</button>
          <button class="profile-action-btn danger" onclick="App.deleteChat('${chat.id}','dm')">🗑️ Delete Chat</button>
        </div>`;
    } else if (this.state.activeChatType === 'group') {
      content.innerHTML = `
        <div class="profile-card">
          <div class="profile-avatar-lg" style="background:${chat.avatar}">${chat.name.charAt(0)}</div>
          <h2>${chat.name}</h2>
          <p class="profile-status">${chat.memberCount} members</p>
        </div>
        <div class="profile-section"><h4>Description</h4><p>${chat.description || 'No description'}</p></div>
        <div class="profile-section"><h4>Members</h4>
          ${chat.members.map(m => `<div class="member-item"><div class="member-avatar" style="background:${m.avatar}">${m.name.charAt(0)}</div><span>${m.name}</span><span class="member-status ${m.status}">${m.status}</span></div>`).join('')}
        </div>`;
    } else {
      content.innerHTML = `
        <div class="profile-card">
          <div class="profile-avatar-lg" style="background:${chat.avatar}">${chat.name.charAt(0)}</div>
          <h2>${chat.name}</h2>
          <p class="profile-status">${(chat.subscriberCount || 0).toLocaleString()} subscribers</p>
        </div>
        <div class="profile-section"><h4>Description</h4><p>${chat.description || 'No description'}</p></div>`;
    }
  },

  // ═══════ COMPOSE MODAL ═══════
  openCompose() {
    document.getElementById('compose-modal').style.display = 'flex';
    this.state.composeSelected = [];
    this.renderComposeContacts();
  },

  renderComposeContacts(filter = '') {
    const list = document.getElementById('compose-contacts');
    const filtered = CONTACTS.filter(c => c.name.toLowerCase().includes(filter.toLowerCase()));
    list.innerHTML = filtered.map(c => `
      <div class="compose-contact ${this.state.composeSelected.includes(c.id) ? 'selected' : ''}" data-id="${c.id}">
        <div class="compose-contact-avatar" style="background:${c.avatar}">${c.name.charAt(0)}</div>
        <span>${c.name}</span>
        <span class="compose-check">${this.state.composeSelected.includes(c.id) ? '✓' : ''}</span>
      </div>
    `).join('');
    list.querySelectorAll('.compose-contact').forEach(el => {
      el.addEventListener('click', () => {
        const id = el.dataset.id;
        if (this.state.composing === 'dm') {
          this.state.composeSelected = [id];
        } else {
          const idx = this.state.composeSelected.indexOf(id);
          if (idx >= 0) this.state.composeSelected.splice(idx, 1);
          else this.state.composeSelected.push(id);
        }
        this.renderComposeContacts(document.getElementById('compose-search').value);
        this.updateComposeSelected();
      });
    });
  },

  updateComposeSelected() {
    const el = document.getElementById('compose-selected');
    el.innerHTML = this.state.composeSelected.map(id => {
      const c = CONTACTS.find(x => x.id === id);
      return c ? `<span class="compose-chip">${c.name} <button data-rm="${id}">✕</button></span>` : '';
    }).join('');
    el.querySelectorAll('button').forEach(b => {
      b.addEventListener('click', () => {
        this.state.composeSelected = this.state.composeSelected.filter(x => x !== b.dataset.rm);
        this.renderComposeContacts(document.getElementById('compose-search').value);
        this.updateComposeSelected();
      });
    });
  },

  executeCompose() {
    if (!this.state.composeSelected.length) return;
    if (this.state.composing === 'dm') {
      this.createDMChat(this.state.composeSelected[0]);
    } else if (this.state.composing === 'group') {
      const name = document.getElementById('group-name-input').value.trim() || 'New Group';
      SupaDB.createGroup(name, this.state.composeSelected);
      this.renderGroupList();
      this.switchTab('groups');
    } else if (this.state.composing === 'channel') {
      const name = document.getElementById('group-name-input').value.trim() || 'New Channel';
      SupaDB.createChannel(name, '');
      this.renderChannelList();
      this.switchTab('channels');
    }
    document.getElementById('compose-modal').style.display = 'none';
  },

  // ═══════ EMOJI PICKER ═══════
  toggleEmojiPicker() {
    const picker = document.getElementById('emoji-picker');
    this.state.emojiPickerOpen = !this.state.emojiPickerOpen;
    picker.style.display = this.state.emojiPickerOpen ? 'block' : 'none';
    if (this.state.emojiPickerOpen) this.renderEmojis();
  },

  renderEmojis(filter = '') {
    const grid = document.getElementById('emoji-grid');
    const filtered = filter ? EMOJIS.filter(e => e.includes(filter)) : EMOJIS;
    grid.innerHTML = filtered.map(e => `<button class="emoji-item">${e}</button>`).join('');
    grid.querySelectorAll('.emoji-item').forEach(el => {
      el.addEventListener('click', () => {
        const input = document.getElementById('message-input');
        input.value += el.textContent;
        input.focus();
      });
    });
  },

  // ═══════ CALLS ═══════
  startCall(type) {
    const chat = SupaDB.findChat(this.state.activeChat, this.state.activeChatType);
    if (!chat || this.state.activeChatType !== 'dm') return;
    const modal = document.getElementById('call-modal');
    modal.style.display = 'flex';
    document.getElementById('call-name').textContent = chat.contact.name;
    document.getElementById('call-status-text').textContent = type === 'video' ? 'Video calling...' : 'Calling...';
    const avatarEl = document.getElementById('call-avatar-large');
    avatarEl.style.background = chat.contact.avatar;
    avatarEl.textContent = chat.contact.name.charAt(0);

    // Simulate call connection
    this.callTimer = null;
    this.callSeconds = 0;
    setTimeout(() => {
      if (modal.style.display === 'none') return;
      document.getElementById('call-status-text').textContent = 'Connected';
      document.getElementById('call-timer').style.display = 'block';
      this.callTimer = setInterval(() => {
        this.callSeconds++;
        const m = Math.floor(this.callSeconds / 60).toString().padStart(2, '0');
        const s = (this.callSeconds % 60).toString().padStart(2, '0');
        document.getElementById('call-timer').textContent = m + ':' + s;
      }, 1000);
    }, 2000);
  },

  endCall() {
    document.getElementById('call-modal').style.display = 'none';
    if (this.callTimer) clearInterval(this.callTimer);
    document.getElementById('call-timer').style.display = 'none';
  },

  // ═══════ SEARCH ═══════
  handleSearch(query) {
    this.state.searchQuery = query;
    if (!query) { this.renderChatList(); this.renderGroupList(); this.renderChannelList(); return; }
    const q = query.toLowerCase();
    const filterChat = (list, type, el) => {
      const filtered = list.filter(c => {
        const name = (c.contact ? c.contact.name : c.name).toLowerCase();
        const hasMsg = c.messages.some(m => m.text.toLowerCase().includes(q));
        return name.includes(q) || hasMsg;
      });
      document.getElementById(el).innerHTML = filtered.map(c => this.chatItemHTML(c, type)).join('');
      document.getElementById(el).querySelectorAll('.chat-item').forEach(e => {
        e.addEventListener('click', () => this.openChat(e.dataset.chatId, type));
      });
    };
    filterChat(CHATS, 'dm', 'chat-list');
    filterChat(GROUPS, 'group', 'group-list');
    filterChat(CHANNELS, 'channel', 'channel-list');
  },

  // ═══════ SIDEBAR MENU ═══════
  toggleSidebarMenu() {
    const menu = document.getElementById('sidebar-menu');
    menu.style.display = menu.style.display === 'none' ? 'flex' : 'none';
  },

  // ═══════ TOASTS ═══════
  showToast(title, message) {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.innerHTML = `<strong>${title}</strong><p>${message}</p>`;
    container.appendChild(toast);
    requestAnimationFrame(() => toast.classList.add('show'));
    setTimeout(() => { toast.classList.remove('show'); setTimeout(() => toast.remove(), 300); }, 3000);
  },

  // ═══════ STORY CREATION ═══════
  publishStory() {
    const text = document.getElementById('story-text-input').value.trim();
    if (!text) return;
    SupaDB.publishStory(this.state.storyType, text, this.state.storyGradient);
    document.getElementById('create-story-modal').style.display = 'none';
    document.getElementById('story-text-input').value = '';
    this.renderStories();
    this.showToast('Story Published', 'Your story is now live! ✨');
  },

  // ═══════ EVENT BINDING ═══════
  bindEvents() {
    // Tabs
    document.querySelectorAll('.nav-tab').forEach(tab => {
      tab.addEventListener('click', () => this.switchTab(tab.dataset.tab));
    });

    // Search
    const searchInput = document.getElementById('search-input');
    const searchClear = document.getElementById('search-clear');
    searchInput.addEventListener('input', () => {
      this.handleSearch(searchInput.value);
      searchClear.style.display = searchInput.value ? 'block' : 'none';
    });
    searchClear.addEventListener('click', () => { searchInput.value = ''; searchClear.style.display = 'none'; this.handleSearch(''); });

    // Message input
    const msgInput = document.getElementById('message-input');
    msgInput.addEventListener('keydown', e => {
      if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); this.sendMessage(); }
    });
    msgInput.addEventListener('input', () => {
      msgInput.style.height = 'auto';
      msgInput.style.height = Math.min(msgInput.scrollHeight, 120) + 'px';
    });

    // Send button
    document.getElementById('send-btn').addEventListener('click', () => this.sendMessage());

    // Compose
    document.getElementById('compose-btn').addEventListener('click', () => this.openCompose());
    document.getElementById('close-compose-modal').addEventListener('click', () => { document.getElementById('compose-modal').style.display = 'none'; });
    document.getElementById('compose-create-btn').addEventListener('click', () => this.executeCompose());
    document.getElementById('compose-search').addEventListener('input', e => this.renderComposeContacts(e.target.value));

    // Compose tabs
    document.querySelectorAll('.compose-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        document.querySelectorAll('.compose-tab').forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        this.state.composing = tab.dataset.compose;
        const nameInput = document.getElementById('group-name-input');
        nameInput.style.display = tab.dataset.compose !== 'dm' ? 'block' : 'none';
        nameInput.placeholder = tab.dataset.compose === 'group' ? 'Group name...' : 'Channel name...';
        document.getElementById('compose-create-btn').textContent = tab.dataset.compose === 'dm' ? 'Start Chat' : tab.dataset.compose === 'group' ? 'Create Group' : 'Create Channel';
        this.state.composeSelected = [];
        this.renderComposeContacts();
        this.updateComposeSelected();
      });
    });

    // Emoji
    document.getElementById('emoji-btn').addEventListener('click', () => this.toggleEmojiPicker());
    document.getElementById('emoji-search').addEventListener('input', e => this.renderEmojis(e.target.value));

    // Calls
    document.getElementById('voice-call-btn').addEventListener('click', () => this.startCall('voice'));
    document.getElementById('video-call-btn').addEventListener('click', () => this.startCall('video'));
    document.getElementById('call-end-btn').addEventListener('click', () => this.endCall());

    // Chat info
    document.getElementById('chat-info-btn').addEventListener('click', () => this.openRightPanel());
    document.getElementById('close-right-panel').addEventListener('click', () => {
      document.getElementById('right-panel').style.display = 'none';
      this.state.rightPanelOpen = false;
    });

    // Back button
    document.getElementById('back-btn').addEventListener('click', () => {
      this.state.activeChat = null;
      document.getElementById('empty-state').style.display = 'flex';
      document.getElementById('active-chat').style.display = 'none';
    });

    // Menu
    document.getElementById('menu-btn').addEventListener('click', () => this.toggleSidebarMenu());
    document.getElementById('sidebar-menu-overlay').addEventListener('click', () => this.toggleSidebarMenu());

    // Story viewer
    document.getElementById('story-close-btn').addEventListener('click', () => this.closeStory());
    document.getElementById('story-nav-prev').addEventListener('click', () => { if (this.currentStory) this.showStoryItem(this.currentStory.index - 1); });
    document.getElementById('story-nav-next').addEventListener('click', () => { if (this.currentStory) this.showStoryItem(this.currentStory.index + 1); });
    document.getElementById('story-reply-send').addEventListener('click', () => {
      const input = document.getElementById('story-reply-input');
      if (input.value.trim()) { this.showToast('Reply Sent', '↩️ ' + input.value); input.value = ''; }
    });

    // Story creation
    document.getElementById('close-story-modal').addEventListener('click', () => { document.getElementById('create-story-modal').style.display = 'none'; });
    document.getElementById('publish-story-btn').addEventListener('click', () => this.publishStory());
    document.querySelectorAll('.story-type-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.story-type-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this.state.storyType = btn.dataset.type;
      });
    });
    document.querySelectorAll('.gradient-option').forEach(opt => {
      opt.addEventListener('click', () => {
        this.state.storyGradient = opt.dataset.gradient;
        document.getElementById('story-preview').style.background = opt.dataset.gradient;
        document.querySelectorAll('.gradient-option').forEach(o => o.classList.remove('active'));
        opt.classList.add('active');
      });
    });

    // Close context menu on click outside
    document.addEventListener('click', () => {
      document.getElementById('context-menu').style.display = 'none';
      if (this.state.emojiPickerOpen) {
        // Close emoji picker on outside click (with delay to allow emoji selection)
      }
    });

    // Keyboard shortcuts
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') {
        document.getElementById('context-menu').style.display = 'none';
        document.getElementById('compose-modal').style.display = 'none';
        document.getElementById('create-story-modal').style.display = 'none';
        if (this.state.emojiPickerOpen) this.toggleEmojiPicker();
        this.closeStory();
        this.endCall();
      }
    });

    // Menu items
    document.getElementById('menu-nightmode')?.addEventListener('click', () => {
      document.body.classList.toggle('light-mode');
      this.toggleSidebarMenu();
    });
    document.getElementById('menu-settings-nav')?.addEventListener('click', () => { this.switchTab('settings'); this.toggleSidebarMenu(); });
    document.getElementById('menu-contacts-nav')?.addEventListener('click', () => { this.switchTab('contacts'); this.toggleSidebarMenu(); });
    document.getElementById('menu-saved')?.addEventListener('click', () => { this.showToast('Saved Messages', 'No saved messages yet'); this.toggleSidebarMenu(); });
    document.getElementById('menu-archived')?.addEventListener('click', () => { this.showToast('Archived', 'No archived chats'); this.toggleSidebarMenu(); });
    document.getElementById('menu-calls')?.addEventListener('click', () => { this.showToast('Calls', 'Call history will appear here'); this.toggleSidebarMenu(); });

    // Attach button
    document.getElementById('attach-btn').addEventListener('click', () => this.showToast('Attach', 'Select a file to send'));
    // Mic button
    document.getElementById('mic-btn').addEventListener('click', () => this.showToast('Voice', 'Hold to record a voice message 🎙️'));

    // Supabase realtime listeners
    SupaDB.on('message:received', ({ chatId, chatType, message }) => {
      if (this.state.activeChat === chatId) {
        const chat = SupaDB.findChat(chatId, chatType);
        if (chat) this.renderMessages(chat);
      }
      this.refreshLists();
      const sender = CONTACTS.find(c => c.id === message.senderId);
      if (sender) this.showToast(sender.name, message.text);
    });
  },

  // ═══════ SIMULATIONS (Demo mode) ═══════
  startSimulations() {
    // Simulate incoming messages periodically
    setInterval(() => {
      if (Math.random() > 0.7) {
        const chat = CHATS[Math.floor(Math.random() * CHATS.length)];
        if (!chat) return;
        const replies = ["Hey there! 👋", "What's new?", "Check this out 🔥", "Are you free later?", "Just pushed a new update", "Love the new design ✨", "Meeting at 5?", "Great work! 💯"];
        const msg = { id: 'msg_sim_' + Date.now(), senderId: chat.contact.id, text: replies[Math.floor(Math.random() * replies.length)], timestamp: Date.now(), status: 'received', reactions: [], replyTo: null };
        chat.messages.push(msg);
        chat.lastMessage = msg;
        if (this.state.activeChat !== chat.id) chat.unread = (chat.unread || 0) + 1;
        if (this.state.activeChat === chat.id) this.renderMessages(chat);
        this.refreshLists();
      }
    }, 15000);

    // Simulate online/offline status changes
    setInterval(() => {
      const c = CONTACTS[Math.floor(Math.random() * CONTACTS.length)];
      c.status = c.status === 'online' ? 'offline' : 'online';
      c.lastSeen = Date.now();
    }, 20000);

    this.updateBadges();
  },
};

document.addEventListener('DOMContentLoaded', () => App.init());
