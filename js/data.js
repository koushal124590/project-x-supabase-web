/**
 * PROJECT X — Data Layer
 * Mock data simulating a full Telegram-like messaging platform
 */

const EMOJIS = ['😀','😂','🥰','😎','🤔','😢','🔥','❤️','👍','👎','🎉','💯','🙏','✨','💪','🤣','😍','🥺','😤','🤯','💀','👀','🫡','🤝','💎','⚡','🌟','🎯','🚀','💬','📱','🎮','🎵','📸','🌍','☕','🍕','🏆','💻','🛡️'];

const AVATARS_COLORS = [
  'linear-gradient(135deg, #667eea, #764ba2)',
  'linear-gradient(135deg, #f093fb, #f5576c)',
  'linear-gradient(135deg, #4facfe, #00f2fe)',
  'linear-gradient(135deg, #43e97b, #38f9d7)',
  'linear-gradient(135deg, #fa709a, #fee140)',
  'linear-gradient(135deg, #a18cd1, #fbc2eb)',
  'linear-gradient(135deg, #fccb90, #d57eeb)',
  'linear-gradient(135deg, #e0c3fc, #8ec5fc)',
  'linear-gradient(135deg, #f5576c, #ff6f91)',
  'linear-gradient(135deg, #c0c0c0, #808080)',
];

const STORY_GRADIENTS = [
  'linear-gradient(135deg, #667eea, #764ba2)',
  'linear-gradient(135deg, #f093fb, #f5576c)',
  'linear-gradient(135deg, #4facfe, #00f2fe)',
  'linear-gradient(135deg, #43e97b, #38f9d7)',
  'linear-gradient(135deg, #fa709a, #fee140)',
  'linear-gradient(135deg, #a18cd1, #fbc2eb)',
];

// Current user
const CURRENT_USER = {
  id: 'user_self',
  name: 'You',
  username: '@projectx_user',
  avatar: AVATARS_COLORS[9],
  status: 'online',
  bio: 'Building the future with PROJECT X',
  phone: '+1 234 567 8900',
  lastSeen: Date.now(),
};

// Contacts
const CONTACTS = [
  { id: 'u1', name: 'Alex Rivera', username: '@alexr', avatar: AVATARS_COLORS[0], status: 'online', bio: 'Full-stack developer 🚀', phone: '+1 555 0101', lastSeen: Date.now() },
  { id: 'u2', name: 'Sarah Chen', username: '@sarahc', avatar: AVATARS_COLORS[1], status: 'online', bio: 'Design lead at TechCo ✨', phone: '+1 555 0102', lastSeen: Date.now() },
  { id: 'u3', name: 'Marcus Johnson', username: '@marcusj', avatar: AVATARS_COLORS[2], status: 'offline', bio: 'Crypto enthusiast & trader 💎', phone: '+1 555 0103', lastSeen: Date.now() - 3600000 },
  { id: 'u4', name: 'Emma Wilson', username: '@emmaw', avatar: AVATARS_COLORS[3], status: 'online', bio: 'Photography & travel 📸', phone: '+1 555 0104', lastSeen: Date.now() },
  { id: 'u5', name: 'James Park', username: '@jamesp', avatar: AVATARS_COLORS[4], status: 'offline', bio: 'Gaming | Esports | Code', phone: '+1 555 0105', lastSeen: Date.now() - 7200000 },
  { id: 'u6', name: 'Olivia Brown', username: '@oliviab', avatar: AVATARS_COLORS[5], status: 'online', bio: 'AI researcher @ Stanford 🤖', phone: '+1 555 0106', lastSeen: Date.now() },
  { id: 'u7', name: 'Daniel Kim', username: '@danielk', avatar: AVATARS_COLORS[6], status: 'offline', bio: 'Music producer 🎵', phone: '+1 555 0107', lastSeen: Date.now() - 1800000 },
  { id: 'u8', name: 'Sophia Martinez', username: '@sophiam', avatar: AVATARS_COLORS[7], status: 'online', bio: 'Startup founder 💡', phone: '+1 555 0108', lastSeen: Date.now() },
  { id: 'u9', name: 'Ryan Taylor', username: '@ryant', avatar: AVATARS_COLORS[8], status: 'offline', bio: 'DevOps engineer ⚙️', phone: '+1 555 0109', lastSeen: Date.now() - 5400000 },
  { id: 'u10', name: 'Mia Anderson', username: '@miaa', avatar: AVATARS_COLORS[0], status: 'online', bio: 'UX Designer 🎨', phone: '+1 555 0110', lastSeen: Date.now() },
];

function timeAgo(ts) {
  const d = Date.now() - ts;
  if (d < 60000) return 'just now';
  if (d < 3600000) return Math.floor(d / 60000) + 'm ago';
  if (d < 86400000) return Math.floor(d / 3600000) + 'h ago';
  return Math.floor(d / 86400000) + 'd ago';
}

function formatTime(ts) {
  const d = new Date(ts);
  return d.getHours().toString().padStart(2, '0') + ':' + d.getMinutes().toString().padStart(2, '0');
}

function randomTime(hoursAgo) {
  return Date.now() - Math.floor(Math.random() * hoursAgo * 3600000);
}

// Generate message threads
function generateMessages(contactId, count = 15) {
  const msgs = [];
  const phrases = [
    "Hey, how's it going?", "Did you see the latest update?", "That's awesome! 🔥",
    "Let me know when you're free", "Sure, sounds good to me", "Working on it right now",
    "Can you send me the files?", "Meeting at 3pm today", "Just finished the project! 🎉",
    "Check this out", "Thanks for the help! 🙏", "On my way",
    "That's a great idea", "I'll get back to you soon", "Perfect, let's do it",
    "Have you tried the new features?", "Can't wait for the launch 🚀",
    "The design looks incredible ✨", "Let's schedule a call", "Happy to help!",
    "This is next level 💯", "Agreed, let's move forward", "Sending it now...",
    "How about tomorrow?", "That bug is fixed now 🛠️", "Looking forward to it!",
    "Great progress today 💪", "I love the new UI", "Deploying now...",
    "The WebGL effects are insane!", "PROJECT X is going to be huge"
  ];
  const base = Date.now() - count * 300000;
  for (let i = 0; i < count; i++) {
    const isSelf = Math.random() > 0.45;
    msgs.push({
      id: `msg_${contactId}_${i}`,
      senderId: isSelf ? CURRENT_USER.id : contactId,
      text: phrases[Math.floor(Math.random() * phrases.length)],
      timestamp: base + i * (Math.random() * 400000 + 100000),
      status: isSelf ? (Math.random() > 0.3 ? 'read' : 'delivered') : 'received',
      reactions: Math.random() > 0.7 ? [EMOJIS[Math.floor(Math.random() * 10)]] : [],
      replyTo: null,
    });
  }
  return msgs;
}

// Chats (DMs)
const CHATS = CONTACTS.slice(0, 7).map((c, i) => {
  const messages = generateMessages(c.id, 10 + Math.floor(Math.random() * 15));
  const lastMsg = messages[messages.length - 1];
  return {
    id: `chat_${c.id}`,
    type: 'dm',
    contact: c,
    messages,
    lastMessage: lastMsg,
    unread: Math.random() > 0.5 ? Math.floor(Math.random() * 5) + 1 : 0,
    pinned: i < 2,
    muted: false,
    archived: false,
  };
});

// Groups
const GROUPS = [
  { id: 'g1', name: 'PROJECT X Team', avatar: AVATARS_COLORS[0], members: [CONTACTS[0], CONTACTS[1], CONTACTS[2], CONTACTS[5]], description: 'Core team for PROJECT X development', memberCount: 4, type: 'group' },
  { id: 'g2', name: 'Design Thinking', avatar: AVATARS_COLORS[1], members: [CONTACTS[1], CONTACTS[3], CONTACTS[7], CONTACTS[9]], description: 'UI/UX discussions and inspiration', memberCount: 4, type: 'group' },
  { id: 'g3', name: 'Crypto Alpha', avatar: AVATARS_COLORS[4], members: [CONTACTS[2], CONTACTS[4], CONTACTS[6]], description: 'Market analysis and trading signals 📈', memberCount: 3, type: 'group' },
  { id: 'g4', name: 'Gaming Squad', avatar: AVATARS_COLORS[8], members: [CONTACTS[4], CONTACTS[6], CONTACTS[8]], description: 'Weekly gaming sessions 🎮', memberCount: 3, type: 'group' },
  { id: 'g5', name: 'AI Research Lab', avatar: AVATARS_COLORS[5], members: [CONTACTS[5], CONTACTS[0], CONTACTS[7]], description: 'Latest papers and breakthroughs 🤖', memberCount: 3, type: 'group' },
].map(g => {
  const messages = [];
  const phrases = ["Great update!", "Let's discuss this further", "Anyone available?", "Check the latest commit", "Meeting in 10 mins", "Awesome work team! 🔥", "Need review on this PR", "Deployed to staging", "New design mockups ready ✨", "Who's joining the call?"];
  const base = Date.now() - 20 * 300000;
  for (let i = 0; i < 12; i++) {
    const sender = Math.random() > 0.3 ? g.members[Math.floor(Math.random() * g.members.length)] : CURRENT_USER;
    messages.push({ id: `msg_${g.id}_${i}`, senderId: sender.id, senderName: sender.name, text: phrases[Math.floor(Math.random() * phrases.length)], timestamp: base + i * (Math.random() * 400000 + 100000), status: 'read', reactions: [], replyTo: null });
  }
  const lastMsg = messages[messages.length - 1];
  return { ...g, messages, lastMessage: lastMsg, unread: Math.random() > 0.5 ? Math.floor(Math.random() * 8) + 1 : 0, pinned: false, muted: false, archived: false };
});

// Channels
const CHANNELS = [
  { id: 'ch1', name: 'Tech Daily', avatar: AVATARS_COLORS[2], subscriberCount: 12400, description: 'Daily tech news and updates', type: 'channel', owner: CONTACTS[0] },
  { id: 'ch2', name: 'Design Inspo', avatar: AVATARS_COLORS[3], subscriberCount: 8900, description: 'Best designs from around the web', type: 'channel', owner: CONTACTS[1] },
  { id: 'ch3', name: 'Startup Hub', avatar: AVATARS_COLORS[7], subscriberCount: 23100, description: 'Startup news, funding & tips', type: 'channel', owner: CONTACTS[7] },
].map(ch => {
  const messages = [];
  const posts = ["🔥 Breaking: New AI model released!", "📱 Top 10 apps of the week", "💡 How to build scalable systems", "🚀 Startup of the Day: XYZ raised $50M", "🎨 Design trend: Glassmorphism 2.0", "⚡ Performance tips for React apps", "🌟 Featured: Best open source projects"];
  const base = Date.now() - 15 * 600000;
  for (let i = 0; i < 7; i++) {
    messages.push({ id: `msg_${ch.id}_${i}`, senderId: ch.owner.id, senderName: ch.name, text: posts[i], timestamp: base + i * 800000, status: 'read', reactions: [], views: Math.floor(Math.random() * 5000) + 1000 });
  }
  return { ...ch, messages, lastMessage: messages[messages.length - 1], unread: Math.random() > 0.6 ? Math.floor(Math.random() * 3) + 1 : 0, pinned: false, muted: false };
});

// Stories
const STORIES = [
  { userId: 'u1', user: CONTACTS[0], items: [{ id: 's1_1', type: 'gradient', gradient: STORY_GRADIENTS[0], text: 'Working on something big! 🚀', timestamp: Date.now() - 3600000 }, { id: 's1_2', type: 'gradient', gradient: STORY_GRADIENTS[2], text: 'The future is decentralized ⚡', timestamp: Date.now() - 1800000 }], seen: false },
  { userId: 'u2', user: CONTACTS[1], items: [{ id: 's2_1', type: 'gradient', gradient: STORY_GRADIENTS[1], text: 'New designs dropping soon ✨', timestamp: Date.now() - 7200000 }], seen: false },
  { userId: 'u4', user: CONTACTS[3], items: [{ id: 's4_1', type: 'gradient', gradient: STORY_GRADIENTS[3], text: 'Beautiful sunset today 🌅', timestamp: Date.now() - 5400000 }, { id: 's4_2', type: 'gradient', gradient: STORY_GRADIENTS[4], text: 'Coffee time ☕', timestamp: Date.now() - 2700000 }], seen: true },
  { userId: 'u6', user: CONTACTS[5], items: [{ id: 's6_1', type: 'gradient', gradient: STORY_GRADIENTS[5], text: 'AI breakthrough incoming 🤖', timestamp: Date.now() - 4500000 }], seen: false },
  { userId: 'u8', user: CONTACTS[7], items: [{ id: 's8_1', type: 'gradient', gradient: STORY_GRADIENTS[0], text: 'Just closed our Series A! 🎉', timestamp: Date.now() - 9000000 }], seen: true },
  { userId: 'u10', user: CONTACTS[9], items: [{ id: 's10_1', type: 'gradient', gradient: STORY_GRADIENTS[2], text: 'New portfolio piece 🎨', timestamp: Date.now() - 6300000 }], seen: false },
];

// Settings configuration
const SETTINGS_CONFIG = [
  { section: 'Account', items: [
    { id: 'edit-profile', icon: '👤', label: 'Edit Profile', type: 'action' },
    { id: 'phone-number', icon: '📱', label: 'Phone Number', value: CURRENT_USER.phone, type: 'info' },
    { id: 'username', icon: '@', label: 'Username', value: CURRENT_USER.username, type: 'info' },
    { id: 'bio', icon: '📝', label: 'Bio', value: CURRENT_USER.bio, type: 'info' },
  ]},
  { section: 'Privacy & Security', items: [
    { id: 'last-seen', icon: '🕐', label: 'Last Seen', value: 'Everyone', type: 'select' },
    { id: 'profile-photo', icon: '🖼️', label: 'Profile Photo', value: 'Everyone', type: 'select' },
    { id: 'forwarded-msgs', icon: '↗️', label: 'Forwarded Messages', value: 'Everyone', type: 'select' },
    { id: 'two-step', icon: '🔐', label: 'Two-Step Verification', value: 'Off', type: 'toggle' },
    { id: 'active-sessions', icon: '💻', label: 'Active Sessions', value: '2 devices', type: 'action' },
  ]},
  { section: 'Notifications', items: [
    { id: 'notif-messages', icon: '💬', label: 'Private Chats', value: true, type: 'toggle' },
    { id: 'notif-groups', icon: '👥', label: 'Groups', value: true, type: 'toggle' },
    { id: 'notif-channels', icon: '📢', label: 'Channels', value: true, type: 'toggle' },
    { id: 'notif-sound', icon: '🔊', label: 'Sound', value: true, type: 'toggle' },
    { id: 'notif-vibrate', icon: '📳', label: 'Vibrate', value: false, type: 'toggle' },
  ]},
  { section: 'Appearance', items: [
    { id: 'dark-mode', icon: '🌙', label: 'Dark Mode', value: true, type: 'toggle' },
    { id: 'chat-bg', icon: '🎨', label: 'Chat Background', type: 'action' },
    { id: 'font-size', icon: '🔤', label: 'Font Size', value: 'Medium', type: 'select' },
    { id: 'animations', icon: '✨', label: 'Animations', value: true, type: 'toggle' },
  ]},
  { section: 'Data & Storage', items: [
    { id: 'storage-usage', icon: '💾', label: 'Storage Usage', value: '1.2 GB', type: 'info' },
    { id: 'network-usage', icon: '📊', label: 'Network Usage', value: '3.8 GB', type: 'info' },
    { id: 'auto-download', icon: '📥', label: 'Auto-Download Media', value: 'Wi-Fi only', type: 'select' },
  ]},
];
