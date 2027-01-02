export type AppLanguage = 'en' | 'hi';
export type LanguagePreference = 'auto' | AppLanguage;

export interface Translations {
  playLevel: (level: number) => string;
  worlds: string;
  friends: string;
  rewards: string;
  settings: string;
  closeSettings: string;
  language: string;
  languageAuto: string;
  languageEn: string;
  languageHi: string;
  soundEffects: string;
  backgroundMusic: string;
  bubbleSymbols: string;
  privacyPolicy: string;
  on: string;
  off: string;
  resetProgress: string;
  cancel: string;
  confirmReset: string;
  settingsNote: string;
  lvl: string;
  score: string;
  save: string;
  moves: string;
  swap: string;
  adBadge: string;
  paused: string;
  resume: string;
  restart: string;
  home: string;
  worldMap: string;
  victory: string;
  bossDefeated: string;
  newFriendUnlocked: string;
  nextLevel: string;
  replay: string;
  backToWorlds: string;
  outOfMoves: string;
  outOfMovesBody: string;
  rescued: string;
  extraMovesAd: string;
  extraMovesAdDemo: string;
  grantingMoves: string;
  retryLevel: string;
  adStubNote: string;
  rewardedUnavailable: string;
  waitBeforeAd: string;
  extendedAimShots: (shots: number) => string;
  worldMapTitle: string;
  bossRush: string;
  chooseBoss: string;
  streakBadge: (count: number) => string;
  saveStreak: (count: number) => string;
  globalTab: string;
  localTab: string;
  noGlobalScores: string;
  shareScore: string;
  challengeFriends: string;
  inviteFriends: string;
  newBest: string;
  doubleCoinsAd: (bonus: number) => string;
  doubleCoinsClaimed: string;
  shareCopied: string;
  skipTutorial: string;
  tutorialPrompt: string;
  lastFiveShots: string;
  endlessMode: string;
  endlessBest: string;
  gameOverTitle: string;
  rowsDropIn: (shots: number) => string;
}

export const TRANSLATIONS: Record<AppLanguage, Translations> = {
  en: {
    playLevel: (level) => `Play Level ${level}`,
    worlds: 'Worlds',
    friends: 'Friends',
    rewards: 'Rewards',
    settings: 'Settings',
    closeSettings: 'Close settings',
    language: 'Language',
    languageAuto: 'Auto',
    languageEn: 'English',
    languageHi: 'हिन्दी',
    soundEffects: 'Sound Effects',
    backgroundMusic: 'Background Music',
    bubbleSymbols: 'Bubble Symbols',
    privacyPolicy: 'Privacy Policy',
    on: 'On',
    off: 'Off',
    resetProgress: 'Reset Saved Progress',
    cancel: 'Cancel',
    confirmReset: 'Confirm Reset',
    settingsNote:
      'Progress saves automatically. Language follows your platform setting in Auto mode.',
    lvl: 'LVL',
    score: 'Score',
    save: 'Save',
    moves: 'Moves',
    swap: 'Swap',
    adBadge: 'AD',
    paused: 'Paused',
    resume: 'Resume',
    restart: 'Restart',
    home: 'Home',
    worldMap: 'World Map',
    victory: 'Level Clear!',
    bossDefeated: 'Boss Defeated!',
    newFriendUnlocked: 'New Friend Unlocked!',
    nextLevel: 'Next Level',
    replay: 'Replay',
    backToWorlds: 'Back to Worlds',
    outOfMoves: 'Out of Moves',
    outOfMovesBody: 'Almost there! Keep going to rescue the remaining friends.',
    rescued: 'Rescued',
    extraMovesAd: '+5 Moves (Watch Ad)',
    extraMovesAdDemo: '+5 Moves (Rewarded Ad Demo)',
    grantingMoves: 'Loading Ad…',
    retryLevel: 'Retry Level',
    adStubNote:
      'Browser development stub — native Unity Ads RewardedAd runs in Android build.',
    rewardedUnavailable: 'Rewarded ads are not available on this platform.',
    waitBeforeAd: 'Please wait a moment before watching another ad.',
    extendedAimShots: (shots) =>
      `Extended Aim Guide · ${shots} shot${shots === 1 ? '' : 's'} left`,
    worldMapTitle: 'Worlds',
    bossRush: 'Boss Rush',
    chooseBoss: 'Choose a Boss',
    streakBadge: (count) => `${count} Win Streak`,
    saveStreak: (count) => `Save your ${count} Win Streak!`,
    globalTab: 'Global',
    localTab: 'Local',
    noGlobalScores: 'Global leaderboard is available when playing on Playgama.',
    shareScore: 'Share',
    challengeFriends: 'Challenge Friends',
    inviteFriends: 'Invite Friends',
    newBest: 'NEW BEST!',
    doubleCoinsAd: (bonus) => `2× Coins (+${bonus}) · Watch Ad`,
    doubleCoinsClaimed: '2× Bonus Claimed!',
    shareCopied: 'Challenge link copied! Share it with friends.',
    skipTutorial: 'Skip',
    tutorialPrompt: 'Drag to aim · Release to pop!',
    lastFiveShots: 'Last 5 shots!',
    endlessMode: 'Endless',
    endlessBest: 'Endless Best',
    gameOverTitle: 'Bubbles Reached the Line!',
    rowsDropIn: (shots) => `Drop in ${shots}`,
  },
  hi: {
    playLevel: (level) => `लेवल ${level} खेलें`,
    worlds: 'वर्ल्ड्स',
    friends: 'दोस्त',
    rewards: 'इनाम',
    settings: 'सेटिंग्स',
    closeSettings: 'सेटिंग्स बंद करें',
    language: 'भाषा',
    languageAuto: 'ऑटो',
    languageEn: 'English',
    languageHi: 'हिन्दी',
    soundEffects: 'साउंड इफेक्ट्स',
    backgroundMusic: 'बैकग्राउंड म्यूज़िक',
    bubbleSymbols: 'बबल सिंबल',
    privacyPolicy: 'प्राइवेसी पॉलिसी',
    on: 'चालू',
    off: 'बंद',
    resetProgress: 'सेव प्रोग्रेस रीसेट करें',
    cancel: 'रद्द करें',
    confirmReset: 'रीसेट पक्का करें',
    settingsNote:
      'प्रोग्रेस अपने आप सेव होती है। ऑटो मोड में भाषा प्लेटफॉर्म के हिसाब से सेट होती है।',
    lvl: 'लेवल',
    score: 'स्कोर',
    save: 'बचाएं',
    moves: 'चालें',
    swap: 'बदलें',
    adBadge: 'AD',
    paused: 'रुका हुआ',
    resume: 'जारी रखें',
    restart: 'फिर से शुरू',
    home: 'होम',
    worldMap: 'वर्ल्ड मैप',
    victory: 'लेवल पूरा!',
    bossDefeated: 'बॉस पराजित!',
    newFriendUnlocked: 'नया दोस्त अनलॉक हुआ!',
    nextLevel: 'अगला लेवल',
    replay: 'फिर से खेलें',
    backToWorlds: 'वर्ल्ड्स पर लौटें',
    outOfMoves: 'चालें खत्म',
    outOfMovesBody: 'बस थोड़ा और! बाकी दोस्तों को बचाने के लिए फिर कोशिश करें।',
    rescued: 'बचाए',
    extraMovesAd: '+5 चालें (विज्ञापन देखें)',
    extraMovesAdDemo: '+5 चालें (विज्ञापन डेमो)',
    grantingMoves: 'विज्ञापन लोड हो रहा है…',
    retryLevel: 'फिर से खेलें',
    adStubNote:
      'ब्राउज़र डेमो स्टब — Android बिल्ड में Unity Ads RewardedAd चलेगा।',
    rewardedUnavailable: 'इस प्लेटफॉर्म पर रिवॉर्डेड विज्ञापन उपलब्ध नहीं हैं।',
    waitBeforeAd: 'अगला विज्ञापन देखने से पहले कृपया थोड़ा रुकें।',
    extendedAimShots: (shots) => `लंबी एम गाइड · ${shots} शॉट बाकी`,
    worldMapTitle: 'वर्ल्ड्स',
    bossRush: 'बॉस युद्ध',
    chooseBoss: 'बॉस चुनें',
    streakBadge: (count) => `${count} जीत स्ट्रीक`,
    saveStreak: (count) => `अपनी ${count} जीत स्ट्रीक बचाएं!`,
    globalTab: 'ग्लोबल',
    localTab: 'लोकल',
    noGlobalScores: 'ग्लोबल लीडरबोर्ड Playgama पर खेलने पर उपलब्ध होता है।',
    shareScore: 'शेयर',
    challengeFriends: 'दोस्तों को चैलेंज करें',
    inviteFriends: 'दोस्तों को बुलाएं',
    newBest: 'नया रिकॉर्ड!',
    doubleCoinsAd: (bonus) => `2× कॉइन्स (+${bonus}) · विज्ञापन देखें`,
    doubleCoinsClaimed: '2× बोनस मिल गया!',
    shareCopied: 'चैलेंज लिंक कॉपी हो गया! दोस्तों के साथ शेयर करें।',
    skipTutorial: 'छोड़ें',
    tutorialPrompt: 'खींचकर निशाना लगाएं · छोड़कर फोड़ें!',
    lastFiveShots: 'आख़िरी 5 चालें!',
    endlessMode: 'एंडलेस',
    endlessBest: 'बेस्ट स्कोर',
    gameOverTitle: 'बबल लाइन तक पहुँच गए!',
    rowsDropIn: (shots) => `${shots} शॉट में नीचे`,
  },
};

export function detectLanguageFromTag(rawTag?: string | null): AppLanguage {
  if (!rawTag) return 'en';
  const normalized = rawTag.trim().toLowerCase();
  if (normalized === 'hi' || normalized.startsWith('hi-') || normalized.startsWith('hi_')) {
    return 'hi';
  }
  return 'en';
}

export function resolveAppLanguage(
  preference?: LanguagePreference,
  platformLanguage?: string | null,
  navigatorLanguage?: string | null
): AppLanguage {
  if (preference === 'en' || preference === 'hi') return preference;
  if (platformLanguage && platformLanguage.trim().length > 0) {
    return detectLanguageFromTag(platformLanguage);
  }
  return detectLanguageFromTag(navigatorLanguage);
}

export function nextLanguagePreference(current?: LanguagePreference): LanguagePreference {
  if (current === 'en') return 'hi';
  if (current === 'hi') return 'auto';
  return 'en';
}
