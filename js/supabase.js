/**
 * PROJECT X — Supabase Integration Layer
 * Handles auth, real-time messaging, stories, groups, channels via Supabase
 * Falls back to local mock data when Supabase is not configured
 */

// ══════════════════════════════════════════════════
// CONFIGURE YOUR SUPABASE PROJECT HERE
// ══════════════════════════════════════════════════
const SUPABASE_URL = '';  // e.g. 'https://xxxx.supabase.co'
const SUPABASE_ANON_KEY = ''; // your anon/public key

const SupabaseReady = !!(SUPABASE_URL && SUPABASE_ANON_KEY);
let supabase = null;

// Load Supabase client dynamically if configured
if (SupabaseReady) {
  const script = document.createElement('script');
  script.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.min.js';
  script.onload = () => {
    supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    console.log('🟢 PROJECT X: Supabase connected');
    SupaDB.init();
  };
  document.head.appendChild(script);
}

/**
 * SupaDB — Unified database interface
 * When Supabase is configured, it uses real DB + realtime subscriptions.
 * Otherwise, operates on in-memory mock data seamlessly.
 */
const SupaDB = {
  channels: {},     // Realtime subscription channels
  listeners: {},    // Event listeners: { event: [callbacks] }
  currentUser: null,

  async init() {
    if (!SupabaseReady) {
      console.log('⚡ PROJECT X: Running in offline/demo mode');
      this.currentUser = CURRENT_USER;
      return;
    }
    // Check existing session
    const { data: { session } } = await supabase.auth.getSession();
    if (session) {
      this.currentUser = await this.mapUser(session.user);
      this.subscribeRealtime();
      this.emit('auth:ready', this.currentUser);
    }
  },

  // ═══════ AUTH ═══════
  async signUp(email, password, displayName) {
    if (!SupabaseReady) return { user: CURRENT_USER, error: null };
    const { data, error } = await supabase.auth.signUp({
      email, password,
      options: { data: { display_name: displayName } }
    });
    if (!error && data.user) {
      await supabase.from('profiles').upsert({
        id: data.user.id,
        display_name: displayName,
        username: '@' + displayName.toLowerCase().replace(/\s/g, ''),
        avatar_gradient: AVATARS_COLORS[Math.floor(Math.random() * AVATARS_COLORS.length)],
        status: 'online',
        bio: '',
        created_at: new Date().toISOString()
      });
    }
    return { user: data?.user, error };
  },

  async signIn(email, password) {
    if (!SupabaseReady) return { user: CURRENT_USER, error: null };
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (!error && data.user) {
      this.currentUser = await this.mapUser(data.user);
      this.subscribeRealtime();
      this.emit('auth:ready', this.currentUser);
    }
    return { user: this.currentUser, error };
  },

  async signOut() {
    if (!SupabaseReady) return;
    await supabase.auth.signOut();
    this.unsubscribeAll();
    this.currentUser = null;
    this.emit('auth:signout');
  },

  async mapUser(authUser) {
    const { data } = await supabase.from('profiles').select('*').eq('id', authUser.id).single();
    return data || { id: authUser.id, name: authUser.email, username: '@user', avatar: AVATARS_COLORS[0], status: 'online' };
  },

  // ═══════ MESSAGES ═══════
  async sendMessage(chatId, chatType, text, replyTo = null) {
    const msg = {
      id: 'msg_' + Date.now() + '_' + Math.random().toString(36).substr(2, 6),
      senderId: (this.currentUser || CURRENT_USER).id,
      senderName: (this.currentUser || CURRENT_USER).name,
      text,
      timestamp: Date.now(),
      status: 'sent',
      reactions: [],
      replyTo,
    };

    if (SupabaseReady) {
      const { data, error } = await supabase.from('messages').insert({
        chat_id: chatId, chat_type: chatType,
        sender_id: msg.senderId, sender_name: msg.senderName,
        text: msg.text, reply_to: replyTo,
        created_at: new Date(msg.timestamp).toISOString()
      }).select().single();
      if (data) msg.id = data.id;
    }

    // Also update local data for immediate UI response
    this.addLocalMessage(chatId, chatType, msg);
    this.emit('message:sent', { chatId, chatType, message: msg });
    return msg;
  },

  async loadMessages(chatId, chatType, limit = 50) {
    if (SupabaseReady) {
      const { data } = await supabase.from('messages')
        .select('*')
        .eq('chat_id', chatId)
        .order('created_at', { ascending: true })
        .limit(limit);
      if (data) return data.map(m => ({
        id: m.id, senderId: m.sender_id, senderName: m.sender_name,
        text: m.text, timestamp: new Date(m.created_at).getTime(),
        status: m.status || 'read', reactions: m.reactions || [], replyTo: m.reply_to
      }));
    }
    // Fallback to local
    return this.getLocalMessages(chatId, chatType);
  },

  async deleteMessage(chatId, chatType, messageId) {
    if (SupabaseReady) {
      await supabase.from('messages').delete().eq('id', messageId);
    }
    this.removeLocalMessage(chatId, chatType, messageId);
    this.emit('message:deleted', { chatId, messageId });
  },

  async editMessage(chatId, chatType, messageId, newText) {
    if (SupabaseReady) {
      await supabase.from('messages').update({ text: newText }).eq('id', messageId);
    }
    this.editLocalMessage(chatId, chatType, messageId, newText);
    this.emit('message:edited', { chatId, messageId, newText });
  },

  async addReaction(chatId, chatType, messageId, emoji) {
    const chat = this.findChat(chatId, chatType);
    if (!chat) return;
    const msg = chat.messages.find(m => m.id === messageId);
    if (!msg) return;
    if (msg.reactions.includes(emoji)) {
      msg.reactions = msg.reactions.filter(r => r !== emoji);
    } else {
      msg.reactions.push(emoji);
    }
    if (SupabaseReady) {
      await supabase.from('messages').update({ reactions: msg.reactions }).eq('id', messageId);
    }
    this.emit('message:reaction', { chatId, messageId, reactions: msg.reactions });
  },

  // ═══════ CHATS / GROUPS / CHANNELS ═══════
  async createGroup(name, memberIds) {
    const group = {
      id: 'g_' + Date.now(),
      name,
      avatar: AVATARS_COLORS[Math.floor(Math.random() * AVATARS_COLORS.length)],
      members: memberIds.map(id => CONTACTS.find(c => c.id === id)).filter(Boolean),
      memberCount: memberIds.length,
      description: '',
      type: 'group',
      messages: [],
      lastMessage: null,
      unread: 0, pinned: false, muted: false, archived: false,
    };

    if (SupabaseReady) {
      const { data } = await supabase.from('groups').insert({
        name, avatar: group.avatar, member_ids: memberIds,
        description: '', created_by: (this.currentUser || CURRENT_USER).id
      }).select().single();
      if (data) group.id = data.id;
    }

    GROUPS.push(group);
    this.emit('group:created', group);
    return group;
  },

  async createChannel(name, description) {
    const channel = {
      id: 'ch_' + Date.now(),
      name,
      avatar: AVATARS_COLORS[Math.floor(Math.random() * AVATARS_COLORS.length)],
      subscriberCount: 1,
      description,
      type: 'channel',
      owner: this.currentUser || CURRENT_USER,
      messages: [], lastMessage: null, unread: 0, pinned: false, muted: false,
    };

    if (SupabaseReady) {
      const { data } = await supabase.from('channels').insert({
        name, avatar: channel.avatar, description,
        owner_id: (this.currentUser || CURRENT_USER).id
      }).select().single();
      if (data) channel.id = data.id;
    }

    CHANNELS.push(channel);
    this.emit('channel:created', channel);
    return channel;
  },

  // ═══════ STORIES ═══════
  async publishStory(type, text, gradient) {
    const story = {
      id: 's_' + Date.now(),
      type: type || 'gradient',
      gradient: gradient || STORY_GRADIENTS[0],
      text,
      timestamp: Date.now(),
    };

    if (SupabaseReady) {
      await supabase.from('stories').insert({
        user_id: (this.currentUser || CURRENT_USER).id,
        type: story.type, text, gradient: story.gradient,
        expires_at: new Date(Date.now() + 86400000).toISOString()
      });
    }

    // Add to local stories
    let myStory = STORIES.find(s => s.userId === (this.currentUser || CURRENT_USER).id);
    if (!myStory) {
      myStory = { userId: (this.currentUser || CURRENT_USER).id, user: this.currentUser || CURRENT_USER, items: [], seen: true };
      STORIES.unshift(myStory);
    }
    myStory.items.push(story);
    this.emit('story:published', story);
    return story;
  },

  // ═══════ USER STATUS ═══════
  async updateStatus(status) {
    if (SupabaseReady) {
      await supabase.from('profiles').update({ status, last_seen: new Date().toISOString() })
        .eq('id', (this.currentUser || CURRENT_USER).id);
    }
  },

  async updateProfile(updates) {
    if (SupabaseReady) {
      await supabase.from('profiles').update(updates)
        .eq('id', (this.currentUser || CURRENT_USER).id);
    }
    Object.assign(this.currentUser || CURRENT_USER, updates);
    this.emit('profile:updated');
  },

  // ═══════ REALTIME SUBSCRIPTIONS ═══════
  subscribeRealtime() {
    if (!SupabaseReady || !supabase) return;

    // Subscribe to new messages
    this.channels.messages = supabase
      .channel('messages-realtime')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, payload => {
        const m = payload.new;
        if (m.sender_id !== (this.currentUser || CURRENT_USER).id) {
          const msg = {
            id: m.id, senderId: m.sender_id, senderName: m.sender_name,
            text: m.text, timestamp: new Date(m.created_at).getTime(),
            status: 'received', reactions: [], replyTo: m.reply_to
          };
          this.addLocalMessage(m.chat_id, m.chat_type, msg);
          this.emit('message:received', { chatId: m.chat_id, chatType: m.chat_type, message: msg });
        }
      })
      .subscribe();

    // Subscribe to presence (online/offline)
    this.channels.presence = supabase
      .channel('presence')
      .on('presence', { event: 'sync' }, () => {
        const state = this.channels.presence.presenceState();
        this.emit('presence:sync', state);
      })
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          await this.channels.presence.track({
            user_id: (this.currentUser || CURRENT_USER).id,
            online_at: new Date().toISOString()
          });
        }
      });
  },

  unsubscribeAll() {
    Object.values(this.channels).forEach(ch => { if (ch && ch.unsubscribe) ch.unsubscribe(); });
    this.channels = {};
  },

  // ═══════ LOCAL DATA HELPERS ═══════
  findChat(chatId, chatType) {
    if (chatType === 'dm') return CHATS.find(c => c.id === chatId);
    if (chatType === 'group') return GROUPS.find(g => g.id === chatId);
    if (chatType === 'channel') return CHANNELS.find(ch => ch.id === chatId);
    return null;
  },

  getLocalMessages(chatId, chatType) {
    const chat = this.findChat(chatId, chatType);
    return chat ? chat.messages : [];
  },

  addLocalMessage(chatId, chatType, msg) {
    const chat = this.findChat(chatId, chatType);
    if (chat) {
      chat.messages.push(msg);
      chat.lastMessage = msg;
      if (msg.senderId !== (this.currentUser || CURRENT_USER).id) {
        chat.unread = (chat.unread || 0) + 1;
      }
    }
  },

  removeLocalMessage(chatId, chatType, messageId) {
    const chat = this.findChat(chatId, chatType);
    if (chat) chat.messages = chat.messages.filter(m => m.id !== messageId);
  },

  editLocalMessage(chatId, chatType, messageId, newText) {
    const chat = this.findChat(chatId, chatType);
    if (chat) { const m = chat.messages.find(m => m.id === messageId); if (m) m.text = newText; }
  },

  // ═══════ EVENT SYSTEM ═══════
  on(event, cb) {
    if (!this.listeners[event]) this.listeners[event] = [];
    this.listeners[event].push(cb);
  },

  off(event, cb) {
    if (this.listeners[event]) this.listeners[event] = this.listeners[event].filter(fn => fn !== cb);
  },

  emit(event, data) {
    (this.listeners[event] || []).forEach(cb => cb(data));
  }
};

// Initialize SupaDB
SupaDB.init();
