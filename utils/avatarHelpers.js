/**
 * Avatar Helpers
 * Manages predefined avatars and default assignments.
 */

const PRESET_AVATARS = require('../config/avatarPresets');

function getAvatarUrl(style, seed, color) {
  // Use DiceBear 9.x API for generated avatars
  return `https://api.dicebear.com/9.x/${style}/svg?seed=${seed}&backgroundColor=${color}`;
}

function getDefaultAvatarForUid(uid) {
  let hash = 0;
  for (let i = 0; i < uid.length; i++) {
    hash = uid.charCodeAt(i) + ((hash << 5) - hash);
  }
  const index = Math.abs(hash) % PRESET_AVATARS.length;
  const preset = PRESET_AVATARS[index];
  
  return {
    type: 'preset',
    id: preset.id,
    imageUrl: getAvatarUrl(preset.style, preset.seed, preset.color)
  };
}

function getPresetById(id) {
  return PRESET_AVATARS.find(a => a.id === id);
}

module.exports = {
  PRESET_AVATARS,
  getAvatarUrl,
  getDefaultAvatarForUid,
  getPresetById
};
