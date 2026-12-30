import type { BossPersonalityId } from './boss-roster';
import type { WorldId } from './types';

export type BossOrnamentStyle =
  | 'none'
  | 'halo'
  | 'horns'
  | 'eclipse'
  | 'crown'
  | 'spires'
  | 'petals'
  | 'prism';

export interface ExtendedBossSpec {
  level: number;
  name: string;
  icon: string;
  worldId: WorldId;
  personality: BossPersonalityId;
  portraitFile: string;
  theme: string;
  colorPalette: string;
  accentHex: string;
  barGradient: string;
  barBackground: string;
  specialAttack: string;
  abilityWarning: string;
  defenseName: string;
  hitReactionType: string;
  filterCss: string;
  ornament: BossOrnamentStyle;
  cinematicIntro?: boolean;
}

interface RawBossRow {
  name: string;
  icon: string;
  personality: BossPersonalityId;
  portraitFile: string;
  theme: string;
  specialAttack: string;
  abilityWarning: string;
  defenseName: string;
  hue: number;
  sat?: number;
  bri?: number;
  ornament: BossOrnamentStyle;
  cinematicIntro?: boolean;
}

// 90 completely original boss definitions for Levels 110–1000 (9 worlds × 10 unique bosses each)
// Zero repeated names, zero Roman numerals — every 10th level introduces a brand-new boss!
const RAW_EXTENDED_BOSSES: RawBossRow[] = [
  // === Levels 110–200: Volcano Peaks ===
  { name: 'Magmora', icon: '🌋', personality: 'emberjaw', portraitFile: 'boss-emberjaw.webp', theme: 'Molten Caldera Queen', specialAttack: 'Caldera Eruption', abilityWarning: 'MAGMA ERUPTION!', defenseName: 'Cinder Wall', hue: 18, sat: 1.24, bri: 1.04, ornament: 'horns' },
  { name: 'Scorchfang', icon: '🐺', personality: 'pyrocore', portraitFile: 'boss-pyrocore.webp', theme: 'Ashland Flame Hound', specialAttack: 'Inferno Fang Wave', abilityWarning: 'SCORCH WAVE!', defenseName: 'Ash Aegis', hue: 38, sat: 1.22, bri: 1.06, ornament: 'horns' },
  { name: 'Cindervex', icon: '🔥', personality: 'voltix', portraitFile: 'boss-voltix.webp', theme: 'Brass Furnace Automaton', specialAttack: 'Steam Coil Surge', abilityWarning: 'FURNACE SURGE!', defenseName: 'Thermal Repulsor', hue: -145, sat: 1.28, bri: 1.02, ornament: 'spires' },
  { name: 'Brimstone', icon: '🪨', personality: 'gravok', portraitFile: 'boss-gravok.webp', theme: 'Sulfur Basalt Brute', specialAttack: 'Sulfur Quake Slam', abilityWarning: 'SULFUR QUAKE!', defenseName: 'Basalt Well', hue: -26, sat: 1.32, bri: 0.98, ornament: 'spires' },
  { name: 'Slagzilla', icon: '🦎', personality: 'glopzilla', portraitFile: 'boss-glopzilla.webp', theme: 'Molten Tar Drake', specialAttack: 'Tar Plume Rain', abilityWarning: 'TAR SHOWER!', defenseName: 'Tar Bounce', hue: -72, sat: 1.3, bri: 0.96, ornament: 'horns' },
  { name: 'Obsidia', icon: '🖤', personality: 'voidmancer', portraitFile: 'boss-voidmancer.webp', theme: 'Obsidian Flame Witch', specialAttack: 'Basalt Rift Tear', abilityWarning: 'OBSIDIAN RIFT!', defenseName: 'Ember Blink', hue: 68, sat: 1.18, bri: 0.94, ornament: 'eclipse' },
  { name: 'Flarekraken', icon: '🐙', personality: 'tentaclaw', portraitFile: 'boss-ocean-kraken.webp', theme: 'Boiling Vent Beast', specialAttack: 'Scalding Sweep', abilityWarning: 'BOILING TIDE!', defenseName: 'Steam Whip', hue: 162, sat: 1.34, bri: 1.04, ornament: 'horns' },
  { name: 'Ignicryo', icon: '💠', personality: 'cryonix', portraitFile: 'boss-snow-colossus.webp', theme: 'Steam-Frost Chimera', specialAttack: 'Geyser Shard Spear', abilityWarning: 'GEYSER LANCE!', defenseName: 'Vapor Mirror', hue: 145, sat: 1.26, bri: 1.02, ornament: 'spires' },
  { name: 'Caramelion', icon: '🍯', personality: 'bubble_king', portraitFile: 'boss-candy-monarch.webp', theme: 'Toffee Lava Baron', specialAttack: 'Molten Sugar Burst', abilityWarning: 'SUGAR BLAZE!', defenseName: 'Amber Dome', hue: 24, sat: 1.2, bri: 1.05, ornament: 'crown' },
  { name: 'Vulcanox', icon: '☄️', personality: 'nebulord', portraitFile: 'boss-galaxy-sentinel.webp', theme: 'Volcano Comet Lord', specialAttack: 'Meteor Ring Storm', abilityWarning: 'METEOR STORM!', defenseName: 'Magma Prism', hue: 92, sat: 1.3, bri: 1.06, ornament: 'eclipse', cinematicIntro: true },

  // === Levels 210–300: Golden Desert ===
  { name: 'Dunecrusher', icon: '🏜️', personality: 'gravok', portraitFile: 'boss-gravok.webp', theme: 'Sandstone Relic Titan', specialAttack: 'Oasis Boulder Drop', abilityWarning: 'SANDSTONE SLAM!', defenseName: 'Relic Anchor', hue: 16, sat: 1.18, bri: 1.08, ornament: 'crown' },
  { name: 'Solarix', icon: '☀️', personality: 'nebulord', portraitFile: 'boss-galaxy-sentinel.webp', theme: 'Sunburst Pharaoh Orb', specialAttack: 'Helios Ray Orbit', abilityWarning: 'SOLAR FLARE!', defenseName: 'Sunbeam Prism', hue: 122, sat: 1.32, bri: 1.1, ornament: 'halo' },
  { name: 'Mirajinn', icon: '🧞', personality: 'voidmancer', portraitFile: 'boss-voidmancer.webp', theme: 'Desert Mirage Weaver', specialAttack: 'Illusion Sand Rift', abilityWarning: 'MIRAGE RIFT!', defenseName: 'Mirage Blink', hue: 138, sat: 1.26, bri: 1.06, ornament: 'halo' },
  { name: 'Scaraboss', icon: '🪲', personality: 'voltix', portraitFile: 'boss-voltix.webp', theme: 'Gilded Scarab Engine', specialAttack: 'Gold Coil Arc', abilityWarning: 'SCARAB ZAP!', defenseName: 'Gilded Repulsor', hue: -124, sat: 1.28, bri: 1.08, ornament: 'crown' },
  { name: 'Sandslink', icon: '🐍', personality: 'tentaclaw', portraitFile: 'boss-ocean-kraken.webp', theme: 'Dune Whip Serpent', specialAttack: 'Dust Lash Sweep', abilityWarning: 'SAND LASH!', defenseName: 'Dune Parry', hue: -136, sat: 1.22, bri: 1.08, ornament: 'horns' },
  { name: 'Cactoglop', icon: '🌵', personality: 'glopzilla', portraitFile: 'boss-glopzilla.webp', theme: 'Oasis Slime Cactus', specialAttack: 'Nectar Drop Rain', abilityWarning: 'OASIS DRIP!', defenseName: 'Cactus Bounce', hue: 26, sat: 1.16, bri: 1.02, ornament: 'spires' },
  { name: 'Suncore', icon: '🔆', personality: 'pyrocore', portraitFile: 'boss-pyrocore.webp', theme: 'Solar Furnace Idol', specialAttack: 'Noon Pulse Nova', abilityWarning: 'SOLAR OVERLOAD!', defenseName: 'Heat Mirror', hue: 46, sat: 1.26, bri: 1.1, ornament: 'halo' },
  { name: 'Pyramix', icon: '🔺', personality: 'cryonix', portraitFile: 'boss-snow-colossus.webp', theme: 'Quartz Obelisk Guard', specialAttack: 'Quartz Beam Line', abilityWarning: 'QUARTZ LOCK!', defenseName: 'Quartz Mirror', hue: -140, sat: 1.2, bri: 1.1, ornament: 'prism' },
  { name: 'Taffaraoh', icon: '👑', personality: 'bubble_king', portraitFile: 'boss-candy-monarch.webp', theme: 'Honeycomb Dune King', specialAttack: 'Golden Bubble Burst', abilityWarning: 'GOLD CHARGE!', defenseName: 'Pharaoh Dome', hue: 54, sat: 1.2, bri: 1.06, ornament: 'crown' },
  { name: 'Sphinxor', icon: '🦁', personality: 'emberjaw', portraitFile: 'boss-emberjaw.webp', theme: 'Sovereign Sun Sphinx', specialAttack: 'Blazing Dune Fan', abilityWarning: 'SPHINX ROAR!', defenseName: 'Solar Wall', hue: 28, sat: 1.28, bri: 1.08, ornament: 'halo', cinematicIntro: true },

  // === Levels 310–400: Emerald Oasis & Sandstone ===
  { name: 'Thornmaw', icon: '🌿', personality: 'emberjaw', portraitFile: 'boss-emberjaw.webp', theme: 'Briar Snapper Beast', specialAttack: 'Thorn Cone Blast', abilityWarning: 'THORN BLAST!', defenseName: 'Vine Barrier', hue: 96, sat: 1.25, bri: 1.02, ornament: 'petals' },
  { name: 'Mossgolem', icon: '🌳', personality: 'gravok', portraitFile: 'boss-gravok.webp', theme: 'Ancient Canopy Warden', specialAttack: 'Root Quake Slam', abilityWarning: 'ROOT SLAM!', defenseName: 'Moss Anchor', hue: 82, sat: 1.28, bri: 1.02, ornament: 'petals' },
  { name: 'Venomooze', icon: '🐸', personality: 'glopzilla', portraitFile: 'boss-glopzilla.webp', theme: 'Bayou Bubble Toad', specialAttack: 'Spore Glob Rain', abilityWarning: 'SPORE RAIN!', defenseName: 'Lily Bounce', hue: -28, sat: 1.28, bri: 1.0, ornament: 'petals' },
  { name: 'Jadefang', icon: '🐉', personality: 'cryonix', portraitFile: 'boss-snow-colossus.webp', theme: 'Emerald Jade Sentinel', specialAttack: 'Jade Shard Line', abilityWarning: 'JADE LANCE!', defenseName: 'Jade Mirror', hue: -48, sat: 1.32, bri: 1.02, ornament: 'prism' },
  { name: 'Vineclaw', icon: '🦑', personality: 'tentaclaw', portraitFile: 'boss-ocean-kraken.webp', theme: 'Canopy Vine Kraken', specialAttack: 'Liana Lash Sweep', abilityWarning: 'VINE SWEEP!', defenseName: 'Vine Parry', hue: -64, sat: 1.24, bri: 1.02, ornament: 'petals' },
  { name: 'Sparkfern', icon: '⚡', personality: 'voltix', portraitFile: 'boss-voltix.webp', theme: 'Jungle Relic Dynamo', specialAttack: 'Static Canopy Arc', abilityWarning: 'CANOPY ZAP!', defenseName: 'Amber Coil', hue: -54, sat: 1.26, bri: 1.06, ornament: 'spires' },
  { name: 'Tikihex', icon: '🗿', personality: 'voidmancer', portraitFile: 'boss-voidmancer.webp', theme: 'Temple Idol Phantom', specialAttack: 'Totem Portal Rift', abilityWarning: 'TOTEM RIFT!', defenseName: 'Idol Blink', hue: -96, sat: 1.22, bri: 1.04, ornament: 'crown' },
  { name: 'Amberheart', icon: '🧡', personality: 'pyrocore', portraitFile: 'boss-pyrocore.webp', theme: 'Resin Core Guardian', specialAttack: 'Resin Core Pulse', abilityWarning: 'RESIN PULSE!', defenseName: 'Amber Shield', hue: 30, sat: 1.28, bri: 1.06, ornament: 'halo' },
  { name: 'Berrymonk', icon: '🍇', personality: 'bubble_king', portraitFile: 'bubble-king-hero.webp', theme: 'Wild Orchard Monarch', specialAttack: 'Berry Bubble Burst', abilityWarning: 'BERRY BURST!', defenseName: 'Orchard Dome', hue: -58, sat: 1.22, bri: 1.04, ornament: 'crown' },
  { name: 'Verdantix', icon: '🦚', personality: 'nebulord', portraitFile: 'boss-galaxy-sentinel.webp', theme: 'Primeval Forest Lord', specialAttack: 'Emerald Star Orbit', abilityWarning: 'VERDANT ORBIT!', defenseName: 'Canopy Prism', hue: -112, sat: 1.32, bri: 1.06, ornament: 'petals', cinematicIntro: true },

  // === Levels 410–500: Jungle Ruins ===
  { name: 'Quetzalor', icon: '🦜', personality: 'nebulord', portraitFile: 'boss-galaxy-sentinel.webp', theme: 'Feathered Temple King', specialAttack: 'Plume Comet Orbit', abilityWarning: 'PLUME ORBIT!', defenseName: 'Feather Prism', hue: -158, sat: 1.3, bri: 1.08, ornament: 'halo' },
  { name: 'Runeshell', icon: '🐢', personality: 'gravok', portraitFile: 'boss-gravok.webp', theme: 'Runic Relic Colossus', specialAttack: 'Glyph Slab Slam', abilityWarning: 'RUNE DROP!', defenseName: 'Glyph Anchor', hue: 146, sat: 1.24, bri: 1.0, ornament: 'spires' },
  { name: 'Swampmaw', icon: '🐊', personality: 'emberjaw', portraitFile: 'boss-emberjaw.webp', theme: 'Marsh Flame Gator', specialAttack: 'Swamp Gas Blast', abilityWarning: 'MARSH BLAST!', defenseName: 'Scale Wall', hue: 132, sat: 1.2, bri: 0.98, ornament: 'horns' },
  { name: 'Sporezoid', icon: '🍄', personality: 'glopzilla', portraitFile: 'boss-glopzilla.webp', theme: 'Fungal Jelly Giant', specialAttack: 'Pollen Spore Rain', abilityWarning: 'SPORE DROP!', defenseName: 'Shroom Bounce', hue: 118, sat: 1.28, bri: 1.04, ornament: 'halo' },
  { name: 'Voltbeetle', icon: '🪲', personality: 'voltix', portraitFile: 'boss-voltix.webp', theme: 'Emerald Arc Scarab', specialAttack: 'Jungle Bolt Chain', abilityWarning: 'ARC SURGE!', defenseName: 'Arc Repulsor', hue: -26, sat: 1.3, bri: 1.04, ornament: 'horns' },
  { name: 'Coralix', icon: '🪸', personality: 'tentaclaw', portraitFile: 'boss-ocean-kraken.webp', theme: 'Cenote Reef Squid', specialAttack: 'Lagoon Whip Sweep', abilityWarning: 'CENOTE SWEEP!', defenseName: 'Reef Parry', hue: 28, sat: 1.28, bri: 1.06, ornament: 'spires' },
  { name: 'Mistgeist', icon: '🌫️', personality: 'voidmancer', portraitFile: 'boss-voidmancer.webp', theme: 'Rainforest Wraith', specialAttack: 'Fog Gate Rift', abilityWarning: 'MIST RIFT!', defenseName: 'Mist Blink', hue: -118, sat: 1.18, bri: 1.06, ornament: 'eclipse' },
  { name: 'Flintcore', icon: '⚒️', personality: 'pyrocore', portraitFile: 'boss-pyrocore.webp', theme: 'Aztec Hearth Engine', specialAttack: 'Hearth Core Pulse', abilityWarning: 'HEARTH PULSE!', defenseName: 'Flint Shield', hue: -18, sat: 1.24, bri: 1.04, ornament: 'crown' },
  { name: 'Mintfrost', icon: '🧊', personality: 'cryonix', portraitFile: 'boss-snow-colossus.webp', theme: 'Glacier Temple Golem', specialAttack: 'Mist Ice Line', abilityWarning: 'MINT FREEZE!', defenseName: 'Rime Mirror', hue: -24, sat: 1.24, bri: 1.06, ornament: 'prism' },
  { name: 'Oaxalon', icon: '👑', personality: 'bubble_king', portraitFile: 'bubble-king-hero.webp', theme: 'Lost Temple Sovereign', specialAttack: 'Jade Crown Burst', abilityWarning: 'TEMPLE BURST!', defenseName: 'Relic Dome', hue: -138, sat: 1.26, bri: 1.06, ornament: 'crown', cinematicIntro: true },

  // === Levels 510–600: Crystal Caverns ===
  { name: 'Prismata', icon: '💎', personality: 'cryonix', portraitFile: 'boss-snow-colossus.webp', theme: 'Refracted Prism Titan', specialAttack: 'Prism Beam Line', abilityWarning: 'PRISM LOCK!', defenseName: 'Crystal Mirror', hue: 82, sat: 1.38, bri: 1.08, ornament: 'prism' },
  { name: 'Amethystos', icon: '💜', personality: 'bubble_king', portraitFile: 'bubble-king-hero.webp', theme: 'Amethyst Geode King', specialAttack: 'Geode Burst Wave', abilityWarning: 'GEODE BURST!', defenseName: 'Geode Dome', hue: 14, sat: 1.32, bri: 1.06, ornament: 'prism' },
  { name: 'Quartzjaw', icon: '🔷', personality: 'emberjaw', portraitFile: 'boss-emberjaw.webp', theme: 'Rose-Crystal Fang', specialAttack: 'Crystal Shard Fan', abilityWarning: 'SHARD FAN!', defenseName: 'Quartz Wall', hue: -54, sat: 1.3, bri: 1.1, ornament: 'prism' },
  { name: 'Opalisk', icon: '✨', personality: 'voidmancer', portraitFile: 'boss-voidmancer.webp', theme: 'Opal Cavern Oracle', specialAttack: 'Opal Mirror Rift', abilityWarning: 'OPAL RIFT!', defenseName: 'Opal Blink', hue: -42, sat: 1.3, bri: 1.1, ornament: 'prism' },
  { name: 'Magnetron', icon: '🧲', personality: 'voltix', portraitFile: 'boss-voltix.webp', theme: 'Cavern Tesla Core', specialAttack: 'Crystal Chain Arc', abilityWarning: 'TESLA SURGE!', defenseName: 'Polar Field', hue: 46, sat: 1.34, bri: 1.04, ornament: 'spires' },
  { name: 'Slimegem', icon: '🟢', personality: 'glopzilla', portraitFile: 'boss-glopzilla.webp', theme: 'Glowstone Ooze Beast', specialAttack: 'Lumen Glob Rain', abilityWarning: 'LUMEN RAIN!', defenseName: 'Gem Bounce', hue: 66, sat: 1.32, bri: 1.06, ornament: 'prism' },
  { name: 'Aqualith', icon: '🐚', personality: 'tentaclaw', portraitFile: 'boss-ocean-kraken.webp', theme: 'Subterranean Pearl Squid', specialAttack: 'Pearl Wave Sweep', abilityWarning: 'PEARL SWEEP!', defenseName: 'Pearl Parry', hue: -18, sat: 1.3, bri: 1.08, ornament: 'halo' },
  { name: 'Cobalthor', icon: '🪨', personality: 'gravok', portraitFile: 'boss-gravok.webp', theme: 'Cobalt Vault Giant', specialAttack: 'Cobalt Drop Slam', abilityWarning: 'COBALT SLAM!', defenseName: 'Cobalt Well', hue: 178, sat: 1.36, bri: 1.04, ornament: 'spires' },
  { name: 'Rubynova', icon: '❤️', personality: 'pyrocore', portraitFile: 'boss-pyrocore.webp', theme: 'Ruby Reactor Idol', specialAttack: 'Ruby Core Pulse', abilityWarning: 'RUBY PULSE!', defenseName: 'Ruby Shield', hue: -12, sat: 1.34, bri: 1.08, ornament: 'prism' },
  { name: 'Diamonarch', icon: '👑', personality: 'nebulord', portraitFile: 'boss-galaxy-sentinel.webp', theme: 'Diamond Vault Overlord', specialAttack: 'Diamond Star Orbit', abilityWarning: 'DIAMOND ORBIT!', defenseName: 'Diamond Prism', hue: -24, sat: 1.28, bri: 1.14, ornament: 'prism', cinematicIntro: true },

  // === Levels 610–700: Crystal Vaults (Deep Spectrum) ===
  { name: 'Topazur', icon: '🔶', personality: 'emberjaw', portraitFile: 'boss-emberjaw.webp', theme: 'Topaz Cavern Wyrm', specialAttack: 'Topaz Flame Fan', abilityWarning: 'TOPAZ BLAST!', defenseName: 'Topaz Wall', hue: 40, sat: 1.28, bri: 1.08, ornament: 'spires' },
  { name: 'Sapphira', icon: '🔵', personality: 'bubble_king', portraitFile: 'boss-candy-monarch.webp', theme: 'Sapphire Frost Queen', specialAttack: 'Sapphire Pop Burst', abilityWarning: 'SAPPHIRE BURST!', defenseName: 'Sapphire Dome', hue: -146, sat: 1.34, bri: 1.06, ornament: 'crown' },
  { name: 'Ioncore', icon: '⚛️', personality: 'voltix', portraitFile: 'boss-voltix.webp', theme: 'Deep Vault Ion Engine', specialAttack: 'Ion Storm Chain', abilityWarning: 'ION STORM!', defenseName: 'Ion Repulsor', hue: 82, sat: 1.32, bri: 1.06, ornament: 'halo' },
  { name: 'Fluorogoo', icon: '🧪', personality: 'glopzilla', portraitFile: 'boss-glopzilla.webp', theme: 'Phosphor Slime King', specialAttack: 'Phosphor Rain', abilityWarning: 'PHOSPHOR RAIN!', defenseName: 'Glow Bounce', hue: 142, sat: 1.36, bri: 1.04, ornament: 'halo' },
  { name: 'Permafex', icon: '❄️', personality: 'cryonix', portraitFile: 'boss-snow-colossus.webp', theme: 'Deep Ice Architect', specialAttack: 'Subzero Lance', abilityWarning: 'SUBZERO LOCK!', defenseName: 'Subzero Mirror', hue: 24, sat: 1.3, bri: 1.06, ornament: 'spires' },
  { name: 'Nocturnix', icon: '🌙', personality: 'voidmancer', portraitFile: 'boss-voidmancer.webp', theme: 'Cavern Eclipse Mage', specialAttack: 'Shadow Prism Rift', abilityWarning: 'ECLIPSE RIFT!', defenseName: 'Shadow Blink', hue: -16, sat: 1.3, bri: 0.96, ornament: 'eclipse' },
  { name: 'Tideweaver', icon: '🌊', personality: 'tentaclaw', portraitFile: 'boss-ocean-kraken.webp', theme: 'Grotto Tide Master', specialAttack: 'Grotto Tidal Sweep', abilityWarning: 'GROTTO SWEEP!', defenseName: 'Tide Parry', hue: 56, sat: 1.32, bri: 1.06, ornament: 'halo' },
  { name: 'Geodrak', icon: '🗿', personality: 'gravok', portraitFile: 'boss-gravok.webp', theme: 'Deep Core Golem', specialAttack: 'Faultline Slam', abilityWarning: 'FAULTLINE SLAM!', defenseName: 'Fault Anchor', hue: -54, sat: 1.24, bri: 1.02, ornament: 'spires' },
  { name: 'Berylburn', icon: '💥', personality: 'pyrocore', portraitFile: 'boss-pyrocore.webp', theme: 'Beryl Plasma Reactor', specialAttack: 'Beryl Nova Pulse', abilityWarning: 'BERYL OVERLOAD!', defenseName: 'Beryl Shield', hue: 162, sat: 1.32, bri: 1.06, ornament: 'spires' },
  { name: 'Chromahedron', icon: '🔮', personality: 'nebulord', portraitFile: 'boss-galaxy-sentinel.webp', theme: 'Vault Spectrum Sovereign', specialAttack: 'Chroma Orbit Storm', abilityWarning: 'CHROMA STORM!', defenseName: 'Chroma Mirror', hue: 158, sat: 1.34, bri: 1.08, ornament: 'prism', cinematicIntro: true },

  // === Levels 710–800: Sakura Sky ===
  { name: 'Hanabira', icon: '🌸', personality: 'bubble_king', portraitFile: 'boss-candy-monarch.webp', theme: 'Blossom Petal Empress', specialAttack: 'Petal Bubble Burst', abilityWarning: 'PETAL BURST!', defenseName: 'Petal Dome', hue: -12, sat: 1.28, bri: 1.1, ornament: 'petals' },
  { name: 'Kazeclaw', icon: '🍃', personality: 'tentaclaw', portraitFile: 'boss-ocean-kraken.webp', theme: 'Cloud-Wind Serpent', specialAttack: 'Zephyr Lash Sweep', abilityWarning: 'GALE SWEEP!', defenseName: 'Zephyr Parry', hue: -78, sat: 1.22, bri: 1.1, ornament: 'petals' },
  { name: 'Lanternox', icon: '🏮', personality: 'pyrocore', portraitFile: 'boss-pyrocore.webp', theme: 'Sky-Lantern Spirit', specialAttack: 'Lantern Glow Pulse', abilityWarning: 'LANTERN PULSE!', defenseName: 'Lantern Shield', hue: 22, sat: 1.28, bri: 1.12, ornament: 'halo' },
  { name: 'Breezevolt', icon: '🎐', personality: 'voltix', portraitFile: 'boss-voltix.webp', theme: 'Chime-Wind Automaton', specialAttack: 'Chime Arc Chain', abilityWarning: 'CHIME SURGE!', defenseName: 'Gale Repulsor', hue: -96, sat: 1.26, bri: 1.1, ornament: 'petals' },
  { name: 'Mochizilla', icon: '🍡', personality: 'glopzilla', portraitFile: 'boss-glopzilla.webp', theme: 'Pink Mochi Giant', specialAttack: 'Sweet Dew Rain', abilityWarning: 'MOCHI RAIN!', defenseName: 'Mochi Bounce', hue: -146, sat: 1.24, bri: 1.14, ornament: 'petals' },
  { name: 'Frostbloom', icon: '🌷', personality: 'cryonix', portraitFile: 'boss-snow-colossus.webp', theme: 'Winter Blossom Titan', specialAttack: 'Frost Petal Line', abilityWarning: 'FROST BLOOM!', defenseName: 'Blossom Mirror', hue: 118, sat: 1.28, bri: 1.1, ornament: 'petals' },
  { name: 'Tsukimage', icon: '🌙', personality: 'voidmancer', portraitFile: 'boss-voidmancer.webp', theme: 'Moonlit Shrine Mystic', specialAttack: 'Moonbeam Rift', abilityWarning: 'MOON RIFT!', defenseName: 'Moon Blink', hue: -38, sat: 1.24, bri: 1.08, ornament: 'eclipse' },
  { name: 'Toriirock', icon: '⛩️', personality: 'gravok', portraitFile: 'boss-gravok.webp', theme: 'Floating Shrine Golem', specialAttack: 'Shrine Pillar Slam', abilityWarning: 'SHRINE SLAM!', defenseName: 'Shrine Anchor', hue: -22, sat: 1.32, bri: 1.04, ornament: 'crown' },
  { name: 'Akanefang', icon: '🦊', personality: 'emberjaw', portraitFile: 'boss-emberjaw.webp', theme: 'Crimson Dawn Fox-Fiend', specialAttack: 'Dawn Petal Fan', abilityWarning: 'DAWN BLAST!', defenseName: 'Dawn Barrier', hue: -24, sat: 1.3, bri: 1.08, ornament: 'petals' },
  { name: 'Sakuralord', icon: '🌺', personality: 'nebulord', portraitFile: 'boss-galaxy-sentinel.webp', theme: 'Celestial Blossom Sovereign', specialAttack: 'Sakura Halo Orbit', abilityWarning: 'SAKURA ORBIT!', defenseName: 'Sakura Prism', hue: -68, sat: 1.3, bri: 1.12, ornament: 'petals', cinematicIntro: true },

  // === Levels 810–900: Twilight Citadel ===
  { name: 'Duskmonarch', icon: '🌆', personality: 'bubble_king', portraitFile: 'bubble-king-hero.webp', theme: 'Twilight Spire King', specialAttack: 'Dusk Bubble Burst', abilityWarning: 'DUSK BURST!', defenseName: 'Twilight Dome', hue: 48, sat: 1.3, bri: 1.02, ornament: 'eclipse' },
  { name: 'Auroreye', icon: '🌌', personality: 'voidmancer', portraitFile: 'boss-voidmancer.webp', theme: 'Aurora Sightseer', specialAttack: 'Aurora Tear Rift', abilityWarning: 'AURORA RIFT!', defenseName: 'Aurora Blink', hue: -146, sat: 1.34, bri: 1.08, ornament: 'halo' },
  { name: 'Stormspire', icon: '🌩️', personality: 'voltix', portraitFile: 'boss-voltix.webp', theme: 'Tempest Tower Engine', specialAttack: 'Tempest Arc Storm', abilityWarning: 'TEMPEST SURGE!', defenseName: 'Tempest Field', hue: 118, sat: 1.34, bri: 1.04, ornament: 'spires' },
  { name: 'Starjelly', icon: '🪼', personality: 'glopzilla', portraitFile: 'boss-glopzilla.webp', theme: 'Nebula Jelly Drifter', specialAttack: 'Starlight Drip Rain', abilityWarning: 'STAR DRIP!', defenseName: 'Jelly Bounce', hue: 162, sat: 1.36, bri: 1.06, ornament: 'halo' },
  { name: 'Glaciostar', icon: '☄️', personality: 'cryonix', portraitFile: 'boss-snow-colossus.webp', theme: 'Comet Ice Sentinel', specialAttack: 'Comet Ice Line', abilityWarning: 'COMET FREEZE!', defenseName: 'Comet Mirror', hue: 56, sat: 1.32, bri: 1.08, ornament: 'eclipse' },
  { name: 'Abyssalon', icon: '🐙', personality: 'tentaclaw', portraitFile: 'boss-ocean-kraken.webp', theme: 'Void-Sea Leviathan', specialAttack: 'Void Wave Sweep', abilityWarning: 'VOID SWEEP!', defenseName: 'Abyss Parry', hue: 86, sat: 1.34, bri: 1.0, ornament: 'eclipse' },
  { name: 'Quasargolem', icon: '🪨', personality: 'gravok', portraitFile: 'boss-gravok.webp', theme: 'Star-Stone Titan', specialAttack: 'Quasar Slam Drop', abilityWarning: 'QUASAR SLAM!', defenseName: 'Quasar Well', hue: -162, sat: 1.34, bri: 1.06, ornament: 'halo' },
  { name: 'Flarecrest', icon: '🔥', personality: 'emberjaw', portraitFile: 'boss-emberjaw.webp', theme: 'Solar Crest Dragon', specialAttack: 'Twilight Flame Fan', abilityWarning: 'CREST BLAST!', defenseName: 'Crest Wall', hue: -42, sat: 1.34, bri: 1.06, ornament: 'crown' },
  { name: 'Pulsarcore', icon: '💫', personality: 'pyrocore', portraitFile: 'boss-pyrocore.webp', theme: 'Neutron Pulse Engine', specialAttack: 'Pulsar Ring Blast', abilityWarning: 'PULSAR OVERLOAD!', defenseName: 'Pulsar Shield', hue: -148, sat: 1.36, bri: 1.08, ornament: 'halo' },
  { name: 'Eclipseron', icon: '🌑', personality: 'nebulord', portraitFile: 'boss-galaxy-sentinel.webp', theme: 'Eclipse Citadel Warden', specialAttack: 'Total Eclipse Orbit', abilityWarning: 'ECLIPSE ORBIT!', defenseName: 'Eclipse Prism', hue: -112, sat: 1.32, bri: 1.0, ornament: 'eclipse', cinematicIntro: true },

  // === Levels 910–1000: Starlight Throne ===
  { name: 'Chronovex', icon: '⏳', personality: 'voidmancer', portraitFile: 'boss-voidmancer.webp', theme: 'Time-Rift Archon', specialAttack: 'Chrono Tear Rift', abilityWarning: 'TIME RIFT!', defenseName: 'Chrono Blink', hue: 162, sat: 1.34, bri: 1.08, ornament: 'halo' },
  { name: 'Aetherking', icon: '👑', personality: 'bubble_king', portraitFile: 'bubble-king-hero.webp', theme: 'Aether Crown Sovereign', specialAttack: 'Aether Nova Burst', abilityWarning: 'AETHER BURST!', defenseName: 'Aether Dome', hue: -158, sat: 1.34, bri: 1.1, ornament: 'halo' },
  { name: 'Heliosmaw', icon: '🌞', personality: 'emberjaw', portraitFile: 'boss-emberjaw.webp', theme: 'Twin-Sun Devourer', specialAttack: 'Twin-Sun Flame Fan', abilityWarning: 'HELIOS BLAST!', defenseName: 'Helios Wall', hue: 36, sat: 1.36, bri: 1.12, ornament: 'halo' },
  { name: 'Novaengine', icon: '⚡', personality: 'voltix', portraitFile: 'boss-voltix.webp', theme: 'Celestial Dynamo Prime', specialAttack: 'Hyper-Arc Chain', abilityWarning: 'HYPER SURGE!', defenseName: 'Nova Field', hue: 148, sat: 1.34, bri: 1.08, ornament: 'prism' },
  { name: 'Cosmicgoo', icon: '🫧', personality: 'glopzilla', portraitFile: 'boss-glopzilla.webp', theme: 'Astral Nebula Blob', specialAttack: 'Galaxy Glob Rain', abilityWarning: 'ASTRAL RAIN!', defenseName: 'Astral Bounce', hue: -124, sat: 1.38, bri: 1.08, ornament: 'prism' },
  { name: 'Zeroaurora', icon: '❄️', personality: 'cryonix', portraitFile: 'boss-snow-colossus.webp', theme: 'Absolute Zero Regent', specialAttack: 'Aurora Zero Line', abilityWarning: 'ZERO FREEZE!', defenseName: 'Zero Mirror', hue: 112, sat: 1.36, bri: 1.12, ornament: 'crown' },
  { name: 'Starleviathan', icon: '🐋', personality: 'tentaclaw', portraitFile: 'boss-ocean-kraken.webp', theme: 'Star-Ocean Kraken', specialAttack: 'Milky-Way Sweep', abilityWarning: 'STAR SWEEP!', defenseName: 'Comet Parry', hue: 36, sat: 1.34, bri: 1.08, ornament: 'prism' },
  { name: 'Singulith', icon: '🪐', personality: 'gravok', portraitFile: 'boss-gravok.webp', theme: 'Black-Hole Monolith', specialAttack: 'Singularity Slam', abilityWarning: 'SINGULARITY!', defenseName: 'Event Horizon', hue: -108, sat: 1.34, bri: 0.96, ornament: 'eclipse' },
  { name: 'Supernovax', icon: '💥', personality: 'pyrocore', portraitFile: 'boss-pyrocore.webp', theme: 'Star-Core Cataclysm', specialAttack: 'Omega Flare Pulse', abilityWarning: 'SUPERNOVA!', defenseName: 'Starlight Shield', hue: 106, sat: 1.38, bri: 1.12, ornament: 'eclipse' },
  { name: 'Astraeon', icon: '✨', personality: 'nebulord', portraitFile: 'boss-galaxy-sentinel.webp', theme: 'Supreme Starlight Sovereign', specialAttack: 'Astral Infinity Apocalypse', abilityWarning: 'INFINITY ORBIT!', defenseName: 'Omega Veil', hue: 12, sat: 1.38, bri: 1.14, ornament: 'crown', cinematicIntro: true },
];

const WORLD_PALETTES: Record<WorldId, { accent: string; bar: string; bg: string; palette: string }> = {
  forest: { accent: '#25B860', bar: 'linear-gradient(90deg, #16a34a 0%, #4ade80 55%, #facc15 100%)', bg: 'linear-gradient(180deg, rgba(16,56,34,0.95) 0%, rgba(10,30,20,0.95) 100%)', palette: 'Emerald & Gold' },
  ocean: { accent: '#06B6D4', bar: 'linear-gradient(90deg, #0284c7 0%, #22d3ee 55%, #a5f3fc 100%)', bg: 'linear-gradient(180deg, rgba(12,48,88,0.95) 0%, rgba(8,24,48,0.95) 100%)', palette: 'Aqua & Silver' },
  snow: { accent: '#38BDF8', bar: 'linear-gradient(90deg, #0ea5e9 0%, #bae6fd 55%, #ffffff 100%)', bg: 'linear-gradient(180deg, rgba(18,52,92,0.95) 0%, rgba(12,28,58,0.95) 100%)', palette: 'Ice Blue & White' },
  candy: { accent: '#EC4899', bar: 'linear-gradient(90deg, #ec4899 0%, #f472b6 55%, #fde047 100%)', bg: 'linear-gradient(180deg, rgba(102,22,68,0.95) 0%, rgba(56,12,38,0.95) 100%)', palette: 'Rose & Cream' },
  galaxy: { accent: '#A855F7', bar: 'linear-gradient(90deg, #4f46e5 0%, #e879f9 55%, #fde047 100%)', bg: 'linear-gradient(180deg, rgba(34,16,84,0.95) 0%, rgba(14,8,44,0.95) 100%)', palette: 'Indigo & Starlight' },
  volcano: { accent: '#F97316', bar: 'linear-gradient(90deg, #b91c1c 0%, #f97316 55%, #fde047 100%)', bg: 'linear-gradient(180deg, rgba(74,20,10,0.95) 0%, rgba(34,10,6,0.95) 100%)', palette: 'Obsidian & Magma' },
  desert: { accent: '#EAB308', bar: 'linear-gradient(90deg, #b45309 0%, #eab308 55%, #fef08a 100%)', bg: 'linear-gradient(180deg, rgba(72,46,12,0.95) 0%, rgba(34,20,6,0.95) 100%)', palette: 'Sandstone & Solar Gold' },
  jungle: { accent: '#10B981', bar: 'linear-gradient(90deg, #047857 0%, #10b981 55%, #a7f3d0 100%)', bg: 'linear-gradient(180deg, rgba(12,56,42,0.95) 0%, rgba(8,28,22,0.95) 100%)', palette: 'Jade & Moss' },
  crystal: { accent: '#06B6D4', bar: 'linear-gradient(90deg, #4f46e5 0%, #06b6d4 52%, #e879f9 100%)', bg: 'linear-gradient(180deg, rgba(24,22,78,0.95) 0%, rgba(14,12,48,0.95) 100%)', palette: 'Prism Cyan & Violet' },
  sakura: { accent: '#F472B6', bar: 'linear-gradient(90deg, #db2777 0%, #f472b6 55%, #fef08a 100%)', bg: 'linear-gradient(180deg, rgba(84,26,56,0.95) 0%, rgba(40,14,32,0.95) 100%)', palette: 'Blossom Pink & Ivory' },
  throne: { accent: '#C084FC', bar: 'linear-gradient(90deg, #4f46e5 0%, #c084fc 36%, #38bdf8 70%, #fde047 100%)', bg: 'linear-gradient(180deg, rgba(28,14,76,0.96) 0%, rgba(10,6,34,0.96) 100%)', palette: 'Astral Prism & Gold' },
};

function getWorldForExtendedLevel(level: number): WorldId {
  if (level <= 250) return 'volcano';
  if (level <= 400) return 'desert';
  if (level <= 550) return 'jungle';
  if (level <= 700) return 'crystal';
  if (level <= 850) return 'sakura';
  return 'throne';
}

export const EXTENDED_BOSS_SPECS: ExtendedBossSpec[] = RAW_EXTENDED_BOSSES.map((row, idx) => {
  const level = 110 + idx * 10;
  const worldId = getWorldForExtendedLevel(level);
  const wp = WORLD_PALETTES[worldId];
  const sat = row.sat ?? 1.24;
  const bri = row.bri ?? 1.04;
  return {
    level,
    name: row.name,
    icon: row.icon,
    worldId,
    personality: row.personality,
    portraitFile: row.portraitFile,
    theme: row.theme,
    colorPalette: wp.palette,
    accentHex: wp.accent,
    barGradient: wp.bar,
    barBackground: wp.bg,
    specialAttack: row.specialAttack,
    abilityWarning: row.abilityWarning,
    defenseName: row.defenseName,
    hitReactionType: `${row.theme} Recoil & Elemental Burst`,
    filterCss: `hue-rotate(${row.hue}deg) saturate(${sat}) brightness(${bri})`,
    ornament: row.ornament,
    cinematicIntro: row.cinematicIntro || level % 100 === 0,
  };
});

export const EXTENDED_BOSS_BY_LEVEL: ReadonlyMap<number, ExtendedBossSpec> = new Map(
  EXTENDED_BOSS_SPECS.map((spec) => [spec.level, spec])
);
