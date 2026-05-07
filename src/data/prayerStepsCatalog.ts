import type { PrayerStepsCatalog, SituationCategory } from '../types';
import { STATIC_PRAYER_MOODS } from '../types';

const M = STATIC_PRAYER_MOODS;

const ALL_MOODS = [
  M.Happy,
  M.Joyful,
  M.Content,
  M.Peaceful,
  M.Blessed,
  M.Sad,
  M.Confused,
  M.Angry,
  M.Tired,
  M.Awful,
  M.Hopeless,
  M.Mad,
  M.Grateful,
  M.Lonely,
] as const;

const situational = (sit: SituationCategory, text: string) =>
  ({ moods: ALL_MOODS, situations: [sit] as const, text }) as const;

/**
 * Central catalog: language → step title → variants (`moods`, optional `situations`, `text`).
 * `generateDynamicPrayer` picks by recipe + mood (+ situation match with mood-only fallback).
 */
export const PRAYER_STEPS: PrayerStepsCatalog = {
  en: {
    'The Focus': [
// 1. Creative Adoration
  {
    moods: [M.Happy, M.Joyful, M.Blessed],
    text: 'Lord, I look to You today as the Author and Creator of my life. [VS:Psalm 145:3 (NIV)] Great is the Lord and most worthy of praise; his greatness no one can fathom [VE]. Your Name is above every other name, and I recognize Your supreme authority over everything I am feeling right now.',
  },
  // 2. Sovereign Presence in Sorrow
  {
    moods: [M.Sad, M.Heavy, M.Hurting],
    text: 'Father, even in this weight, I acknowledge that You are the sovereign Designer of my soul. [VS:Isaiah 40:28 (NLT)] Have you never heard? Have you never understood? The Lord is the everlasting God, the Creator of all the earth [VE]. You are the one who holds time and my heart in Your hands.',
  },
  // 3. Finding Clarity in the Architect
  {
    moods: [M.Confused],
    text: 'Abba, I pause to honor You as the Architect of Truth. [VS:James 1:5 (NIV)] If any of you lacks wisdom, you should ask God, who gives generously to all without finding fault [VE]. I quiet my chaotic thoughts to recognize that You alone sit on the throne of all knowledge.',
  },
  // 4. Resting in the Sustainer
  {
    moods: [M.Tired],
    text: 'Lord of my breath, I recognize You as the Sustainer who never slumbers. [VS:Psalm 121:3-4 (ESV)] He will not let your foot be moved; he who keeps you will not slumber [VE]. I lean into Your tireless strength and honor You as the one who carries me when I cannot walk.',
  },
  // 5. Worth in the Hands of the Maker
  {
    moods: [M.Awful],
    text: 'Father, I choose to honor the Master Craftsman who knit me together. [VS:Psalm 139:14 (NIV)] I praise you because I am fearfully and wonderfully made; your works are wonderful [VE]. Your definition of me is the only one that holds weight, and I bow before Your perfect handiwork.',
  },
  // 6. Abundance in the Fountain of Life
  {
    moods: [M.Grateful, M.Blessed],
    text: 'Lord, I adore You as the overflowing Fountain of everything good in my world. [VS:Psalm 36:9 (BSB)] For with You is the fountain of life; in Your light we see light [VE]. I lift my eyes to Your holiness, grateful that You are a Father who delights in blessing His children.',
  },
  // 7. Company in the Persistent Presence
  {
    moods: [M.Lonely],
    text: 'Father, I honor You as the Friend who sticks closer than a brother. [VS:Joshua 1:9 (NIV)] Do not be afraid; do not be discouraged, for the Lord your God will be with you wherever you go [VE]. You are the ever-present King, and I recognize Your nearness as my highest honor.',
  },
  // 8. Order in the Righteous King
  {
    moods: [M.Angry, M.Mad],
    text: 'Righteous Father, I acknowledge Your authority over every injustice and every hurt. [VS:Psalm 97:2 (ESV)] Clouds and thick darkness are all around him; righteousness and justice are the foundation of his throne [VE]. I surrender my temper to Your holy government, honoring You as the Judge of all.',
  },
  // 9. Stability in the Anchor of Ages
  {
    moods: [M.Hopeless],
    text: 'Lord, I fix my gaze on You as the Anchor that cannot be moved. [VS:Hebrews 6:19 (NLT)] This hope is a strong and trustworthy anchor for our souls. It leads us through the curtain into God’s inner sanctuary [VE]. I honor Your name as the steady ground beneath my feet.',
  },
  // 10. Peace in the Stillness of the Soul
  {
    moods: [M.Peaceful, M.Content],
    text: 'Abba, I worship You as the Prince of Peace who quiets the storms. [VS:Philippians 4:7 (BSB)] And the peace of God, which surpasses all understanding, will guard your hearts and your minds in Christ Jesus [VE]. You are the silence in my noise, and I adore You for Your tranquility.',
  },
  // 11. Joy in the Reason for my Song
  {
    moods: [M.Joyful, M.Happy],
    text: 'Father, I celebrate Your greatness as the very source of my song today. [VS:Psalm 28:7 (NIV)] The Lord is my strength and my shield; my heart trusts in him, and he helps me. My heart leaps for joy, and with my song I praise him [VE]. I honor You for the light You’ve placed in my spirit.',
  },
  // 12. Safety in the High Tower
  {
    moods: [M.Heavy, M.Sad],
    text: 'Lord, I lift my heart to recognize You as my High Tower and my Refuge. [VS:Psalm 18:2 (BSB)] The LORD is my rock, my fortress, and my deliverer; my God is my rock, in whom I take refuge [VE]. Your name is a safe place, and I honor You for being my protector.',
  },
  // 13. Direction from the Good Shepherd
  {
    moods: [M.Confused, M.Lonely],
    text: 'Abba, I honor You as the Good Shepherd who knows His sheep by name. [VS:John 10:14 (ESV)] I am the good shepherd. I know my own and my own know me [VE]. I quiet myself to hear Your voice, recognizing Your authority to lead me.',
  },
  // 14. Grace in the Multiplier of Mercy
  {
    moods: [M.Blessed, M.Grateful],
    text: 'Father, I am struck by the sheer scale of Your mercy. [VS:Lamentations 3:22-23 (NASB)] The LORD’S lovingkindnesses indeed never cease, for His compassions never fail. They are new every morning [VE]. I adore You for Your relentless, loving pursuit of my heart.',
  },
  // 15. Control in the Keeper of the Heart
  {
    moods: [M.Mad, M.Frustrated],
    text: 'Lord, I remind my spirit that You are the one who holds the world together. [VS:Colossians 1:17 (NIV)] He is before all things, and in him all things hold together [VE]. I honor Your power to bring order to my heart and peace to my circumstances.',
  },
  // 16. Wisdom in the Compass of my Mind
  {
    moods: [M.Confused, M.Tired],
    text: 'Abba, I bow before Your infinite wisdom, acknowledging that Your thoughts are higher than mine. [VS:Isaiah 55:9 (ESV)] For as the heavens are higher than the earth, so are my ways higher than your ways and my thoughts than your thoughts [VE]. You are the Light I follow.',
  },
  // 17. Healing in the Mender of Brokenness
  {
    moods: [M.Hurting, M.Sad],
    text: 'Father, I honor You as the Great Physician who heals without leaving a scar. [VS:Psalm 147:3 (BSB)] He heals the brokenhearted and binds up their wounds [VE]. I recognize Your gentle power at work in the deep places of my soul.',
  },
  // 18. Defense in the Sun and Shield
  {
    moods: [M.Grateful, M.Happy],
    text: 'Lord, I celebrate You as my Sun and my Shield today. [VS:Psalm 84:11 (NLT)] For the Lord God is our sun and our shield. He gives us grace and glory [VE]. I honor You for the warmth of Your favor and the protection of Your hand.',
  },
  // 19. Majesty in the Lord of Hosts
  {
    moods: [M.Blessed, M.Joyful],
    text: 'Holy Father, I am humbled by Your majesty. You are the Lord of Hosts, yet You call me Yours. [VS:1 Chronicles 29:11 (BSB)] Yours, O LORD, is the greatness and the power and the glory and the splendor and the majesty [VE]. I adore You for Your incomprehensible glory.',
  },
  // 20. Satisfaction in My Portion
  {
    moods: [M.Tired, M.Lonely],
    text: 'Abba, I remind my heart that You are all I truly need. [VS:Psalm 73:26 (ESV)] My flesh and my heart may fail, but God is the strength of my heart and my portion forever [VE]. I honor You as my enough, my everything, and my King.',
  },
      {
        moods: [M.Happy, M.Joyful, M.Blessed],
        text: 'Lord, I look to You as the Author of every good thing in my life. [VS:Psalm 16:11 (NIV)] You make known to me the path of life; you will fill me with joy in your presence [VE]. I recognize Your supreme authority and find my light in Your joy today.',
      },
      {
        moods: [M.Happy, M.Grateful],
        text: 'Father, Your name is great and Your goodness is more than I can measure. [VS:Psalm 100:4 (ESV)] I enter Your gates with thanksgiving and Your courts with praise [VE]. My heart is overflowing as I focus on Your character.',
      },
      {
        moods: [M.Sad],
        text: 'Father, even in this weight, I acknowledge that You are the sovereign Designer of my soul. [VS:Psalm 34:18 (ESV)] The Lord is near to the brokenhearted and saves the crushed in spirit [VE]. I need Your nearness right now as I look to Your strength.',
      },
      {
        moods: [M.Confused],
        text: "Lord, I come before You as the source of all truth and clarity. [VS:James 1:5 (NIV)] If any of you lacks wisdom, you should ask God, who gives generously to all without finding fault [VE]. I am leaning on Your infinite perspective because I don't see the path forward.",
      },
      {
        moods: [M.Angry],
        text: 'God, You are the righteous Judge and the source of perfect peace. [VS:James 1:19-20 (NLT)] You must all be quick to listen, slow to speak, and slow to get angry. Human anger does not produce the righteousness God desires [VE]. Help me surrender this fire to Your authority.',
      },
      {
        moods: [M.Tired],
        text: 'Lord, You are the one who sustained the world and the one who sustains my breath. [VS:Matthew 11:28 (BSB)] Come to Me, all you who are weary and burdened, and I will give you rest [VE]. I am coming to You now because You are my only true source of strength.',
      },
      {
        moods: [M.Awful],
        text: "Creator, You are the one who saw me before I was formed and named me Your own. [VS:Psalm 139:14 (NIV)] I praise you because I am fearfully and wonderfully made; your works are wonderful [VE]. I don't feel wonderful, but I choose to honor Your work in me over my own feelings.",
      },
      {
        moods: [M.Hopeless],
        text: 'Father, I look to You as the King who holds my future and my hope. [VS:Jeremiah 29:11 (NIV)] For I know the plans I have for you,” declares the Lord, “plans to prosper you and not to harm you, plans to give you hope and a future [VE]. You are the one I trust.',
      },
    ],
'The Presence': [
  // 1. Radiant Joy (Happy/Joyful)
  {
    moods: [M.Happy, M.Joyful],
    text: 'I invite the radiant atmosphere of Your Spirit to overflow in me today. [VS:Psalm 16:11 (ESV)] In your presence there is fullness of joy; at your right hand are pleasures forevermore [VE]. Let Your gladness be the governing force in every conversation I have.',
  },
  // 2. The Comforting Shadow (Sad/Hurting)
  {
    moods: [M.Sad, M.Hurting],
    text: 'I ask for the weight of Your nearness to settle over my grief. [VS:Psalm 91:1 (NIV)] Whoever dwells in the shelter of the Most High will rest in the shadow of the Almighty [VE]. Establish Your quiet reign in my heart, reminding me that I am never out of Your sight.',
  },
  // 3. The Governor of Peace (Angry/Frustrated)
  {
    moods: [M.Angry, M.Mad, M.Frustrated],
    text: 'I surrender the throne of my emotions to Your Prince of Peace. [VS:Isaiah 9:7 (NLT)] His government and its peace will never end [VE]. Let Your calm authority take the lead where my frustration wants to react, and let Your kingdom rule my temper.',
  },
  // 4. Supernatural Rest (Tired/Exhausted)
  {
    moods: [M.Tired],
    text: 'I invite Your kingdom of rest to take over my exhausted mind. [VS:Exodus 33:14 (BSB)] My presence will go with you, and I will give you rest [VE]. I step into the rhythm of Your grace and ask for Your presence to be my primary source of energy today.',
  },
  // 5. Divine Clarity (Confused/Anxious)
  {
    moods: [M.Confused, M.Anxious],
    text: 'I ask for Your light to break through the fog and establish order in my thoughts. [VS:1 Corinthians 14:33 (ESV)] For God is not a God of confusion but of peace [VE]. Let Your clarity be the government that rules my decisions today.',
  },
  // 6. The Indwelling Friend (Lonely)
  {
    moods: [M.Lonely],
    text: 'I recognize that Your kingdom is not far off, but dwelling right here within me. [VS:John 14:16-17 (NIV)] And I will ask the Father, and he will give you another advocate to help you and be with you forever—the Spirit of truth [VE]. Let Your companionship be the atmosphere I breathe.',
  },
  // 7. Holy Worth (Awful/Low)
  {
    moods: [M.Awful],
    text: 'I invite Your holiness to define this space, drowning out every dark thought about myself. [VS:Psalm 22:3 (KJV)] But thou art holy, O thou that inhabitest the praises of Israel [VE]. Establish Your residence in my heart and let Your truth be the only voice I obey.',
  },
  // 8. The Rising Sun (Hopeless)
  {
    moods: [M.Hopeless],
    text: 'I look for Your kingdom to break through like the dawn. [VS:Luke 1:78-79 (NLT)] Because of God’s tender mercy, the morning light from heaven is about to break upon us, to give light to those who sit in darkness [VE]. Let Your hope be the territory I live in today.',
  },
  // 9. Stable Dominion (General)
  {
    moods: [M.General],
    text: 'I align my day with the reality of Your unshakable throne. [VS:Hebrews 12:28 (BSB)] Therefore, since we are receiving a kingdom that cannot be shaken, let us be thankful [VE]. Let the stability of Your reign be the foundation of my spirit as I move through my tasks.',
  },
  // 10. The Quiet Reign (Content/Peaceful)
  {
    moods: [M.Content, M.Peaceful],
    text: 'I invite the stillness of Your presence to be the center of my focus. [VS:Zephaniah 3:17 (NASB)] He will be quiet in His love, He will rejoice over you with shouts of joy [VE]. Let the gentle power of Your kingdom keep my heart in perfect peace.',
  },
  // 11. Kingdom Radiance (Blessed/Grateful)
  {
    moods: [M.Blessed, M.Grateful],
    text: 'I ask that the favor You’ve shown me would reflect Your kingdom to everyone I encounter. [VS:Matthew 5:16 (NIV)] Let your light shine before others, that they may see your good deeds and glorify your Father in heaven [VE]. Let Your presence be the most visible thing about me today.',
  },
  // 12. The Shelter of the Wings (Heavy/Sad)
  {
    moods: [M.Heavy, M.Sad],
    text: 'I pull Your presence around me like a garment of praise. [VS:Psalm 17:8 (ESV)] Keep me as the apple of your eye; hide me in the shadow of your wings [VE]. Let Your protective reign be the safe place where I process this weight.',
  },
  // 13. Authority Over Fear (Anxious/Fearful)
  {
    moods: [M.Anxious],
    text: 'I invite Your perfect love to take dominion over every fear in my mind. [VS:1 John 4:18 (BSB)] There is no fear in love, but perfect love drives out fear [VE]. Let Your kingdom of love be the boundary line that fear cannot cross.',
  },
  // 14. The Living Water (Tired/Thirsty)
  {
    moods: [M.Tired],
    text: 'I ask for the river of Your presence to refresh my weary soul. [VS:Psalm 46:4 (NIV)] There is a river whose streams make glad the city of God, the holy place where the Most High dwells [VE]. Let Your life-giving reign restore my strength from the inside out.',
  },
  // 15. The King’s Table (Lonely/Unseen)
  {
    moods: [M.Lonely],
    text: 'I recognize that I have a seat at Your table, and I am fully seen by You. [VS:Psalm 23:5 (KJV)] Thou preparest a table before me in the presence of mine enemies [VE]. Let the honor of Your presence be the answer to my loneliness today.',
  },
  // 16. Righteous Calm (Angry/Mad)
  {
    moods: [M.Angry, M.Mad],
    text: 'I ask for Your righteous calm to settle my spirit. [VS:Psalm 46:10 (NASB)] Cease striving and know that I am God; I will be exalted among the nations [VE]. Let Your sovereignty be the peace that rules over my frustration.',
  },
  // 17. The Eternal Perspective (Grieving/Sad)
  {
    moods: [M.Sad, M.Heavy],
    text: 'I invite Your eternal kingdom to broaden my perspective. [VS:2 Corinthians 4:18 (NLT)] So we don’t look at the troubles we can see now; rather, we fix our gaze on things that cannot be seen [VE]. Let Your presence remind me that this world is not the end of the story.',
  },
  // 18. The Good King (Grateful)
  {
    moods: [M.Grateful],
    text: 'I celebrate the kindness of Your reign in my life. [VS:Psalm 145:13 (BSB)] Your kingdom is an everlasting kingdom, and Your dominion endures through all generations [VE]. I invite Your goodness to be the theme of my heart today.',
  },
  // 19. Unshakable Confidence (Confused/Unsure)
  {
    moods: [M.Confused],
    text: 'I anchor my thoughts in the stability of Your presence. [VS:Isaiah 33:6 (NIV)] He will be the sure foundation for your times, a rich store of salvation and wisdom and knowledge [VE]. Let Your government be the certainty I need.',
  },
  // 20. The Indwelling Light (Awful/Dark)
  {
    moods: [M.Awful],
    text: 'I ask for the light of Your presence to dispel the shadows I’m feeling. [VS:1 John 1:5 (ESV)] God is light, and in him is no darkness at all [VE]. Establish Your kingdom of light in me, leaving no room for the lies of the enemy.',
  }
],
'The Purpose': [
  // 1. The Divine Masterpiece (Happy/Blessed)
  {
    moods: [M.Happy, M.Blessed],
    text: 'I choose to walk in the confidence that I am Your intentional design. [VS:Ephesians 2:10 (NLT)] For we are God’s masterpiece. He has created us anew in Christ Jesus, so we can do the good things he planned for us long ago [VE]. I align my day with the good works You’ve already prepared for me.',
  },
  // 2. Higher Thoughts (Confused/Anxious)
  {
    moods: [M.Confused, M.Anxious],
    text: 'I surrender my need to figure everything out and lean into Your infinite perspective. [VS:Isaiah 55:8-9 (BSB)] For My thoughts are not your thoughts, neither are your ways My ways, declares the LORD [VE]. I trust that Your purpose is higher and better than the path I can see right now.',
  },
  // 3. The Gold in the Fire (Sad/Hurting)
  {
    moods: [M.Sad, M.Hurting],
    text: 'Even in this pain, I trust that You are refining something precious in my soul. [VS:Job 23:10 (NIV)] But he knows the way that I take; when he has tested me, I will come forth as gold [VE]. I align my heart with Your restorative purpose, even when it hurts.',
  },
  // 4. Relinquishing the Gavel (Angry/Mad)
  {
    moods: [M.Angry, M.Mad],
    text: 'I step off the judgment seat and trust that You are the only one who sees the heart. [VS:Romans 12:19 (NLT)] Dear friends, never take revenge. Leave that to the righteous anger of God [VE]. I choose to stay in Your purpose of grace rather than my own desire for justice.',
  },
  // 5. The Restful Striving (Tired/Exhausted)
  {
    moods: [M.Tired],
    text: 'I release the pressure to perform and instead choose to rest in Your finished work. [VS:Hebrews 4:10 (BSB)] For whoever enters God’s rest also rests from his own work, just as God did from His [VE]. I align my will with Your rhythm of grace today.',
  },
  // 6. The Potter’s Hand (Awful/Low)
  {
    moods: [M.Awful],
    text: 'I stop fighting my limitations and put myself back in Your hands. [VS:Jeremiah 18:6 (NIV)] Like clay in the hand of the potter, so are you in my hand [VE]. I trust Your purpose for me, even when I feel broken or incomplete.',
  },
  // 7. The Living Sacrifice (General)
  {
    moods: [M.General],
    text: 'I offer my day as an act of worship, letting Your desires become my own. [VS:Romans 12:1 (ESV)] I appeal to you therefore, brothers, by the mercies of God, to present your bodies as a living sacrifice [VE]. I choose Your way over my own today.',
  },
  // 8. Established Steps (Unsure/Confused)
  {
    moods: [M.Confused],
    text: 'I trust that You are guiding my feet even when I feel like I’m wandering. [VS:Psalm 37:23 (NASB)] The steps of a man are established by the LORD, and He delights in his way [VE]. I align my direction with Your lead, trusting You to steady me.',
  },
  // 9. The Good Pleasure (Joyful/Grateful)
  {
    moods: [M.Joyful, M.Grateful],
    text: 'I celebrate the fact that You are working in me to bring about Your best for my life. [VS:Philippians 2:13 (NLT)] For God is working in you, giving you the desire and the power to do what pleases him [VE]. I choose to delight in what delights You today.',
  },
  // 10. The Anchor of Hope (Hopeless)
  {
    moods: [M.Hopeless],
    text: 'I choose to believe Your promise of a future, even when the present feels dark. [VS:Jeremiah 29:11 (NIV)] For I know the plans I have for you,” declares the Lord, “plans to prosper you and not to harm you [VE]. I align my spirit with the hope You have spoken over me.',
  },
  // 11. Abiding in the Vine (Content/Peaceful)
  {
    moods: [M.Content, M.Peaceful],
    text: 'I recognize that my only true purpose is to stay connected to You. [VS:John 15:5 (BSB)] I am the vine; you are the branches. If you remain in Me and I in you, you will bear much fruit [VE]. I surrender the need to "do" and choose to simply "be" in You.',
  },
  // 12. The Refining Fire (Frustrated/Mad)
  {
    moods: [M.Frustrated, M.Mad],
    text: 'I choose to see this frustration as a tool for my growth. [VS:1 Peter 1:7 (NLT)] These trials will show that your faith is genuine. It is being tested as fire tests and purifies gold [VE]. I align my will with the character You are building in me.',
  },
  // 13. Seeking the First Thing (General)
  {
    moods: [M.General],
    text: 'I strip away the distractions and focus on the one thing that matters. [VS:Matthew 6:33 (ESV)] But seek first the kingdom of God and his righteousness, and all these things will be added to you [VE]. I align my priorities with Yours today.',
  },
  // 14. Walking in the Light (Grateful/Happy)
  {
    moods: [M.Grateful, M.Happy],
    text: 'I choose to live in the light of Your truth rather than the shadows of my own making. [VS:1 John 1:7 (BSB)] But if we walk in the light, as He is in the light, we have fellowship with one another [VE]. I align my conduct with Your holiness today.',
  },
  // 15. The Lamp and the Path (Confused/Lost)
  {
    moods: [M.Confused],
    text: 'I look to Your Word to show me the very next step I need to take. [VS:Psalm 119:105 (NIV)] Your word is a lamp for my feet, a light on my path [VE]. I surrender my need for the whole map and trust Your purpose for this single moment.',
  },
  // 16. Gentle Guidance (Lonely/Unseen)
  {
    moods: [M.Lonely],
    text: 'I trust that You are leading me toward the community and connection I need. [VS:Psalm 32:8 (NLT)] The Lord says, “I will guide you along the best pathway for your life. I will advise you and watch over you [VE]. I align my heart with Your heart for me.',
  },
  // 17. Strength in Weakness (Tired/Awful)
  {
    moods: [M.Tired, M.Awful],
    text: 'I stop trying to be strong and instead let Your power be the force that moves me. [VS:2 Corinthians 12:9 (BSB)] My grace is sufficient for you, for My power is perfected in weakness [VE]. I surrender my pride and align with Your strength.',
  },
  // 18. The Architect’s Peace (Peaceful/Content)
  {
    moods: [M.Peaceful, M.Content],
    text: 'I rest in the knowledge that You are the one who orders the seasons of my life. [VS:Ecclesiastes 3:11 (NIV)] He has made everything beautiful in its time [VE]. I choose to be content with Your timing and Your purpose today.',
  },
  // 19. The Unshakable Foundation (Anxious)
  {
    moods: [M.Anxious],
    text: 'I build my day on Your promises rather than my fears. [VS:Matthew 7:24 (ESV)] Everyone then who hears these words of mine and does them will be like a wise man who built his house on the rock [VE]. I align my mind with Your truth.',
  },
  // 20. Glory in the Finish (General)
  {
    moods: [M.General],
    text: 'I trust that You are a God who finishes what He begins. [VS:Philippians 1:6 (BSB)] being confident of this, that He who began a good work in you will carry it on to completion [VE]. I surrender my anxiety about the future and trust Your perfect purpose. Amen.',
  }
],
'The Needs': [
  // 1. The Source of Abundance (Happy/Joyful)
  {
    moods: [M.Happy, M.Joyful],
    text: 'I recognize today that every good gift I’m enjoying flows directly from Your hand. [VS:James 1:17 (NIV)] Every good and perfect gift is from above, coming down from the Father of the heavenly lights [VE]. Thank You for the provision that fuels my joy, and I trust You for [UI].',
  },
  // 2. Emotional Sustenance (Sad/Hurting)
  {
    moods: [M.Sad, M.Hurting],
    text: 'I am leaning on You for the emotional strength that I simply don’t have on my own. [VS:Psalm 34:17 (BSB)] The righteous cry out, and the LORD hears them; He delivers them from all their troubles [VE]. Be the bread that sustains my heart as I process [UI].',
  },
  // 3. Mental Manna (Confused/Anxious)
  {
    moods: [M.Confused, M.Anxious],
    text: 'I look to You for the clarity and peace I need to move forward today. [VS:Philippians 4:19 (NLT)] And this same God who takes care of me will supply all your needs from his glorious riches [VE]. I trust You to provide the wisdom I lack concerning [UI].',
  },
  // 4. Physical & Soul Rest (Tired/Exhausted)
  {
    moods: [M.Tired],
    text: 'Lord, my tank is empty and I look to You as my only true source of energy. [VS:Isaiah 40:29 (ESV)] He gives power to the faint, and to him who has no might he increases strength [VE]. Provide the physical and mental fuel I need for [UI].',
  },
  // 5. Divine Connection (Lonely)
  {
    moods: [M.Lonely],
    text: 'I ask for the provision of Your presence to fill the quiet spaces in my day. [VS:Psalm 68:6 (NASB)] God makes a home for the lonely; He leads out the prisoners into prosperity [VE]. I trust You to provide the community I need and help me with [UI].',
  },
  // 6. Sufficient Grace (Awful/Low)
  {
    moods: [M.Awful],
    text: 'I stop trying to prove my worth and instead receive Your grace as my daily bread. [VS:2 Corinthians 12:9 (NIV)] My grace is sufficient for you, for my power is made perfect in weakness [VE]. Please provide a fresh sense of Your love as I face [UI].',
  },
  // 7. Patient Provision (Angry/Mad)
  {
    moods: [M.Angry, M.Mad],
    text: 'I ask for the spiritual bread of self-control and a quiet spirit. [VS:Galatians 5:22-23 (BSB)] But the fruit of the Spirit is love, joy, peace, patience, kindness... [VE] Provide the restraint I need to honor You in the middle of [UI].',
  },
  // 8. The Bread of Hope (Hopeless)
  {
    moods: [M.Hopeless],
    text: 'I look to You for the hope I need to believe in tomorrow again. [VS:Lamentations 3:24 (NLT)] I say to myself, “The Lord is my inheritance; therefore, I will hope in him!” [VE] Be my sustainer as I lift up [UI].',
  },
  // 9. Daily Direction (General)
  {
    moods: [M.General],
    text: 'I recognize that I cannot navigate this day without Your guidance. [VS:Psalm 32:8 (ESV)] I will instruct you and teach you in the way you should go; I will counsel you with my eye upon you [VE]. I trust Your provision for [UI].',
  },
  // 10. The Satisfaction of Contentment (Content/Peaceful)
  {
    moods: [M.Content, M.Peaceful],
    text: 'Thank You for being enough for me in this very moment. [VS:Psalm 23:1 (BSB)] The LORD is my shepherd; I shall not want [VE]. I rest in Your complete provision and trust You with the details of [UI].',
  },
  // 11. Strength for the Task (Grateful/Happy)
  {
    moods: [M.Grateful, M.Happy],
    text: 'I am so thankful for the opportunities You’ve placed before me today. [VS:Colossians 1:11 (NLT)] We also pray that you will be strengthened with all his glorious power so you will have all the endurance and patience you need [VE]. Provide the focus I need for [UI].',
  },
  // 12. Protection as Provision (Anxious)
  {
    moods: [M.Anxious],
    text: 'I ask for the provision of Your peace to act as a guard over my mind. [VS:Isaiah 26:3 (NASB)] You will keep him in perfect peace, whose mind is stayed on You [VE]. Please protect my thoughts and provide a way through [UI].',
  },
  // 13. The Manna of Today (Tired)
  {
    moods: [M.Tired],
    text: 'I’m not looking for a year’s worth of strength—just enough for right now. [VS:Matthew 6:11 (KJV)] Give us this day our daily bread [VE]. I trust You to sustain me through the next few hours and especially through [UI].',
  },
  // 14. Relational Bread (Lonely/Sad)
  {
    moods: [M.Lonely, M.Sad],
    text: 'I look to You to provide the comfort that only comes from being known and loved. [VS:2 Corinthians 1:3-4 (NIV)] The Father of compassion and the God of all comfort, who comforts us in all our troubles [VE]. Thank You for meeting my need for [UI].',
  },
  // 15. The Provider of Courage (Hopeless/Anxious)
  {
    moods: [M.Hopeless, M.Anxious],
    text: 'I ask for the bread of courage to face what is in front of me. [VS:Deuteronomy 31:8 (NLT)] Do not be afraid or discouraged, for the Lord will personally go ahead of you. He will be with you [VE]. I trust Your provision for [UI].',
  },
  // 16. Intellectual Fuel (Confused)
  {
    moods: [M.Confused],
    text: 'I ask for the mental capacity and wisdom to handle the complexities of my day. [VS:Proverbs 2:6 (BSB)] For the LORD gives wisdom; from His mouth come knowledge and understanding [VE]. I lean on Your insight for [UI].',
  },
  // 17. The Peace of Provision (Blessed/Content)
  {
    moods: [M.Blessed, M.Content],
    text: 'I am resting in the truth that You are a Father who delights in giving good gifts. [VS:Matthew 7:11 (ESV)] How much more will your Father who is in heaven give good things to those who ask him! [VE] Thank You for providing [UI].',
  },
  // 18. Vitality for Service (Grateful/Happy)
  {
    moods: [M.Grateful, M.Happy],
    text: 'I ask for the physical health and vitality to serve others well today. [VS:3 John 1:2 (NIV)] I pray that you may enjoy good health and that all may go well with you [VE]. I trust You for the strength to handle [UI].',
  },
  // 19. Spiritual Sustenance (General)
  {
    moods: [M.General],
    text: 'I recognize that man does not live by bread alone, but by every word from Your mouth. [VS:Matthew 4:4 (BSB)] Man shall not live by bread alone, but by every word that comes from the mouth of God [VE]. Feed my spirit as I consider [UI].',
  },
  // 20. The Fullness of Christ (General)
  {
    moods: [M.General],
    text: 'I find my ultimate satisfaction in You, the Bread of Life. [VS:John 6:35 (NLT)] I am the bread of life. Whoever comes to me will never be hungry again [VE]. I trust You to meet every one of my needs, including [UI]. Amen.',
  }
],
'The Release': [
  // 1. The Clean Ledger (Happy/Grateful)
  {
    moods: [M.Happy, M.Grateful],
    text: 'I walk into this day with a light heart because I know the ledger between us is clean. [VS:Colossians 2:14 (NIV)] Having canceled the charge of our legal indebtedness, which stood against us and condemned us; he has taken it away, nailing it to the cross [VE]. I choose to live in this freedom and extend it to everyone I meet.',
  },
  // 2. Breaking the Anchor (Angry/Mad)
  {
    moods: [M.Angry, M.Mad],
    text: 'I refuse to let this offense anchor me to the past; I surrender my right to get even. [VS:Mark 11:25 (ESV)] And whenever you stand praying, forgive, if you have anything against anyone [VE]. I release the person who hurt me into Your hands, trusting Your justice over my own.',
  },
  // 3. No Condemnation (Awful/Low)
  {
    moods: [M.Awful],
    text: 'I stop agreeing with the voice of shame and start agreeing with Your Word of grace. [VS:Romans 8:1 (BSB)] Therefore, there is now no condemnation for those who are in Christ Jesus [VE]. I accept Your total forgiveness for my failures and I choose to forgive myself.',
  },
  // 4. Dropping the Weight (Tired/Heavy)
  {
    moods: [M.Tired, M.Heavy],
    text: 'Father, I come to You exhausted by my own mistakes, but I find no scowl on Your face. [VS:Micah 7:18 (NASB)] He does not retain His anger forever, because He delights in unchanging love [VE]. I drop the weight of my regrets at Your feet and breathe in Your mercy.',
  },
  // 5. Washing the Spirit (Sad/Hurting)
  {
    moods: [M.Sad, M.Hurting],
    text: 'I ask that You would wash away the bitterness that has started to settle in the quiet places of my heart. [VS:Psalm 51:10 (NLT)] Create in me a clean heart, O God. Renew a loyal spirit within me [VE]. Restore the joy of my relationship with You.',
  },
  // 6. The Heart of Flesh (Mad/Frustrated)
  {
    moods: [M.Mad, M.Frustrated],
    text: 'Lord, take this heart that has grown hard with frustration and make it soft again. [VS:Ezekiel 36:26 (NIV)] I will give you a new heart and put a new spirit in you; I will remove from you your heart of stone and give you a heart of flesh [VE]. I release my need to be right.',
  },
  // 7. Distance from the Debt (General)
  {
    moods: [M.General],
    text: 'I am resting in the truth that my mistakes no longer define the distance between us. [VS:Psalm 103:12 (BSB)] As far as the east is from the west, so far has He removed our transgressions from us [VE]. Thank You for the relief of being fully known and fully forgiven.',
  },
  // 8. Releasing the 'Should-Haves' (Confused/Anxious)
  {
    moods: [M.Confused, M.Anxious],
    text: 'I release the "should haves" and the endless replays of my past choices. [VS:Isaiah 43:25 (ESV)] I, even I, am he who blots out your transgressions, for my own sake, and remembers your sins no more [VE]. I move forward with a clear conscience today.',
  },
  // 9. The Power to Forgive (Angry/Lonely)
  {
    moods: [M.Angry, M.Lonely],
    text: 'Help me extend the same massive grace to others that You have so lavishly poured on me. [VS:Ephesians 4:32 (NLT)] Instead, be kind to each other, tenderhearted, forgiving one another, just as God through Christ has forgiven you [VE]. I choose to let go of the hurt.',
  },
  // 10. Breaking the Cycle (Awful/Mad)
  {
    moods: [M.Awful, M.Mad],
    text: 'I step out from under the cycle of guilt and I step into Your light. [VS:1 John 1:7 (BSB)] But if we walk in the light, as He is in the light, we have fellowship with one another, and the blood of Jesus His Son cleanses us from all sin [VE]. I am clean and I am Yours.',
  },
  // 11. The Debt-Free Life (Blessed/Joyful)
  {
    moods: [M.Blessed, M.Joyful],
    text: 'My joy is deep today because I know I am no longer a slave to my past. [VS:Galatians 5:1 (NIV)] It is for freedom that Christ has set us free. Stand firm, then, and do not let yourselves be burdened again by a yoke of slavery [VE]. I choose freedom today.',
  },
  // 12. Merciful Silence (Anxious/Confused)
  {
    moods: [M.Anxious, M.Confused],
    text: 'I quiet the internal accuser with the reality of Your mercy. [VS:Romans 8:33-34 (NLT)] Who dares accuse us whom God has chosen for his own? No one, for God himself has given us right standing with himself [VE]. I release my anxiety to Your grace.',
  },
  // 13. Renewing the Mind (Hopeless/Tired)
  {
    moods: [M.Hopeless, M.Tired],
    text: 'Father, I ask for a total renewal of my mind where shame has tried to take root. [VS:Lamentations 3:22-23 (NASB)] The LORD’S lovingkindnesses indeed never cease, for His compassions never fail. They are new every morning [VE]. I accept this fresh start.',
  },
  // 14. Forgiving the Situation (Frustrated/Mad)
  {
    moods: [M.Frustrated, M.Mad],
    text: 'I release my frustration with the circumstances I cannot change. [VS:Philippians 4:6-7 (BSB)] Do not be anxious about anything, but in everything by prayer and petition, with thanksgiving, present your requests to God [VE]. I let go of the need for an apology I may never get.',
  },
  // 15. The Light Burden (Tired)
  {
    moods: [M.Tired],
    text: 'I stop trying to carry the weight of being "perfect" and I rest in Your perfection. [VS:Matthew 11:30 (KJV)] For my yoke is easy, and my burden is light [VE]. I release the pressure to perform and simply receive Your love.',
  },
  // 16. Tenderhearted Strength (Angry/Sad)
  {
    moods: [M.Angry, M.Sad],
    text: 'Lord, don’t let my heart become calloused by the people who have failed me. [VS:Colossians 3:13 (BSB)] Bear with one another and forgive any complaint you may have against someone, as the Lord forgave you [VE]. I choose to remain tenderhearted.',
  },
  // 17. The New Creation (Awful/Hopeless)
  {
    moods: [M.Awful, M.Hopeless],
    text: 'I refuse to be defined by the person I used to be. [VS:2 Corinthians 5:17 (NASB)] Therefore if anyone is in Christ, he is a new creature; the old things passed away; behold, new things have come [VE]. I release my old identity to Your new life in me.',
  },
  // 18. Boundless Mercy (Grateful/Blessed)
  {
    moods: [M.Grateful, M.Blessed],
    text: 'I am overwhelmed by the truth that Your mercy is bigger than my greatest mess. [VS:Psalm 130:3-4 (NIV)] If you, Lord, kept a record of sins, Lord, who could stand? But with you there is forgiveness [VE]. Thank You for the gift of a clean heart.',
  },
  // 19. Clear Eyes (Confused/Lost)
  {
    moods: [M.Confused],
    text: 'I ask for the clarity that comes from a clear conscience. [VS:Psalm 51:12 (BSB)] Restore to me the joy of Your salvation, and sustain me with a willing spirit [VE]. I release my confusion to Your cleansing presence.',
  },
  // 20. The Peace of the Father (General)
  {
    moods: [M.General],
    text: 'I end this release by resting in the peace that comes from being right with You. [VS:Romans 5:1 (NLT)] Therefore, since we have been made right in God’s sight by faith, we have peace with God [VE]. I am forgiven. I am at peace. Amen.',
  }
],
'The Shield': [
  // 1. Faithful Guard (General/Happy)
  {
    moods: [M.General, M.Happy],
    text: 'I step out today with the confidence that You are walking beside me and guarding my way. [VS:2 Thessalonians 3:3 (NIV)] But the Lord is faithful, and he will strengthen you and protect you from the evil one [VE]. I find my safety in Your strength and refuse to be moved by fear.',
  },
  // 2. The Hiding Place (Sad/Hopeless)
  {
    moods: [M.Sad, M.Hopeless],
    text: 'When the world feels like it’s closing in, I duck into the shelter of Your presence. [VS:Psalm 18:2 (NLT)] The Lord is my rock, my fortress, and my savior; my God is my rock, in whom I find protection [VE]. Protect me from the lie that this pain is permanent or that I am unprotected.',
  },
  // 3. Shield Against Burnout (Tired)
  {
    moods: [M.Tired],
    text: 'Lord, be a wall between me and the pressure to overextend myself today. [VS:Galatians 6:9 (ESV)] And let us not grow weary of doing good, for in due season we will reap, if we do not give up [VE]. Be my shield against exhaustion and protect my heart from the temptation to quit.',
  },
  // 4. Armor of Truth (Confused/Anxious)
  {
    moods: [M.Confused, M.Anxious],
    text: 'I wrap myself in Your truth to guard against the "what-ifs" and the noise of my own mind. [VS:Ephesians 6:14 (BSB)] Stand firm then, with the belt of truth buckled around your waist [VE]. Protect my thoughts from spiraling and be the clarity that keeps me steady.',
  },
  // 5. Defender of Worth (Awful/Low)
  {
    moods: [M.Awful],
    text: 'I look to You to defend my heart against the dark thoughts that try to tell me I’m not enough. [VS:Psalm 3:3 (NIV)] But you, Lord, are a shield around me, my glory, the One who lifts my head high [VE]. Be the guard that stops the voice of the accuser from reaching my soul.',
  },
  // 6. Quenching the Fire (Angry/Mad)
  {
    moods: [M.Angry, M.Mad],
    text: 'I lift up the shield of faith to catch the arrows of bitterness before they take root. [VS:Ephesians 6:16 (NLT)] In addition to all these, hold up the shield of faith to stop the fiery arrows of the devil [VE]. Protect my tongue and my reactions from causing damage in this moment.',
  },
  // 7. Watchful Shepherd (Lonely)
  {
    moods: [M.Lonely],
    text: 'Even when I feel unseen by the world, I trust that Your eyes are fixed on me in protection. [VS:Psalm 121:7-8 (BSB)] The LORD will guard you from all evil; He will preserve your soul [VE]. Be my constant companion and the shield that keeps me from the lie that I am forgotten.',
  },
  // 8. The Unshakable Rock (Peaceful/Content)
  {
    moods: [M.Peaceful, M.Content],
    text: 'I rest in the quiet security of Your hand, knowing that nothing can snatch me away. [VS:Psalm 62:2 (ESV)] He alone is my rock and my salvation, my fortress; I shall not be greatly shaken [VE]. Keep my heart fixed on You as my only true source of safety.',
  },
  // 9. Guardian of the Mind (Anxious)
  {
    moods: [M.Anxious],
    text: 'I ask for Your peace to act as a sentry at the door of my mind. [VS:Philippians 4:7 (NIV)] And the peace of God, which transcends all understanding, will guard your hearts and your minds in Christ Jesus [VE]. Protect me from the specific fear of [UI].',
  },
  // 10. Strength in the Open (Grateful/Happy)
  {
    moods: [M.Grateful, M.Happy],
    text: 'I walk in the open today, knowing that Your favor surrounds me like a shield. [VS:Psalm 5:12 (BSB)] For You, O LORD, bless the righteous; You surround them with Your favor as with a shield [VE]. Protect the joy You’ve given me from the distractions of the day.',
  },
  // 11. Refuge from the Storm (Heavy/Sad)
  {
    moods: [M.Heavy, M.Sad],
    text: 'Lord, be my strong tower while the storm of this season passes by. [VS:Proverbs 18:10 (ESV)] The name of the Lord is a strong tower; the righteous man runs into it and is safe [VE]. I take refuge in Your character and trust You to shield me from [UI].',
  },
  // 12. Shield of the Lowly (Awful/Small)
  {
    moods: [M.Awful],
    text: 'I am small, but You are my great Defender. [VS:Psalm 34:7 (NLT)] For the angel of the Lord is a guard; he surrounds and defends all who fear him [VE]. Protect me from the pressure to be anyone other than who You made me to be.',
  },
  // 13. Faithful Promises as Armor (Hopeless)
  {
    moods: [M.Hopeless],
    text: 'I hold onto Your promises as my only defense against despair today. [VS:Psalm 91:4 (BSB)] He will cover you with His feathers, and under His wings you will find refuge; His faithfulness will be your shield and rampart [VE]. Be my defense against [UI].',
  },
  // 14. Protector of the Path (Confused/Lost)
  {
    moods: [M.Confused],
    text: 'I trust You to guard my steps even when I cannot see the ground ahead of me. [VS:Proverbs 2:8 (NIV)] For he guards the course of the just and protects the way of his faithful ones [VE]. Be the shield that keeps me from wandering into [UI].',
  },
  // 15. The Shadow of the Almighty (Sad/Lonely)
  {
    moods: [M.Sad, M.Lonely],
    text: 'I find my hiding place in the shadow of Your wings today. [VS:Psalm 17:8 (KJV)] Keep me as the apple of the eye, hide me under the shadow of thy wings [VE]. Protect my spirit from the coldness of this season and keep me warm in Your love.',
  },
  // 16. Guard of the Tongue (Mad/Frustrated)
  {
    moods: [M.Mad, M.Frustrated],
    text: 'Lord, set a guard over my mouth and a shield over my heart while I am frustrated. [VS:Psalm 141:3 (BSB)] Set a guard, O LORD, over my mouth; keep watch over the door of my lips [VE]. Protect me from letting my current anger turn into a sin that hurts others.',
  },
  // 17. Deliverer from the Dark (Awful/Dark)
  {
    moods: [M.Awful],
    text: 'I look to You as the one who breaks the power of darkness and brings me into the light. [VS:Colossians 1:13 (NIV)] For he has rescued us from the dominion of darkness and brought us into the kingdom of the Son he loves [VE]. Be my shield against the lies of [UI].',
  },
  // 18. Steadfast Fortress (General/Grateful)
  {
    moods: [M.General, M.Grateful],
    text: 'I celebrate the fact that I don’t have to defend myself because You are my protector. [VS:Psalm 28:7 (ESV)] The Lord is my strength and my shield; in him my heart trusts, and I am helped [VE]. Thank You for being the wall that stands between me and [UI].',
  },
  // 19. Presence as Protection (Lonely/Quiet)
  {
    moods: [M.Lonely],
    text: 'I recognize that Your very presence is the shield that keeps me safe. [VS:Genesis 15:1 (NLT)] Do not be afraid, Abram, for I will protect you, and your reward will be great [VE]. I am safe because I am with You, and I trust You to guard me through [UI].',
  },
  {
    moods: [M.General],
    text: 'I end this prayer in the safety of Your unchanging name. [VS:Deuteronomy 33:27 (BSB)] The eternal God is your dwelling place, and underneath are the everlasting arms [VE]. Protect me now and through the rest of this day as I rest in Your power. Amen.',
  }
],
    'The Honor': [
      {
        moods: [M.General],
        text: 'Everything I have and everything I am belongs to You. [VS:1 Chronicles 29:11 (NIV)] Yours, Lord, is the greatness and the power and the glory and the majesty and the splendor, for everything in heaven and earth is yours [VE]. You are the King over all. Amen.',
      },
      {
        moods: [
          M.Happy,
          M.Joyful,
          M.Content,
          M.Peaceful,
          M.Blessed,
          M.Sad,
          M.Confused,
          M.Angry,
          M.Tired,
          M.Awful,
          M.Hopeless,
          M.Mad,
          M.Grateful,
          M.Lonely,
        ],
        text: 'For Yours is the kingdom and the power and the glory forever. Amen.',
      },
    ],
    'The Gratitude': [
      {
        moods: [M.General],
        situations: ['THANKSGIVING'],
        text: 'Lord, I am overwhelmed by Your constant kindness. [VS:Psalm 107:1 (ESV)] Oh give thanks to the Lord, for he is good, for his steadfast love endures forever! [VE] I can see the evidence of Your favor in my life, specifically here: [UI].',
      },
      situational(
        'THANKSGIVING',
        'Lord, [VS:Psalm 9:1 (NIV)] I will give thanks to you, Lord, with all my heart; I will tell of all your wonderful deeds [VE]. I name Your goodness aloud today.'
      ),
      {
        moods: ALL_MOODS,
        text: 'Thank You for meeting me here. I receive this moment as gift and return praise to You.',
      },
    ],
    'The Evidence': [
      situational(
        'THANKSGIVING',
        'You have shown Yourself faithful. [VS:Lamentations 3:22-23 (ESV)] The steadfast love of the Lord never ceases; his mercies never come to an end; they are new every morning [VE]. I mark what You have done.'
      ),
      {
        moods: ALL_MOODS,
        text: 'I recount the ways You have carried me—small and large—and let gratitude settle in my chest.',
      },
    ],
    'The Dedication': [
      situational(
        'THANKSGIVING',
        'With a glad heart I offer myself again. [VS:Romans 12:1 (NIV)] Offer your bodies as a living sacrifice, holy and pleasing to God—this is true worship [VE]. Use my life today for Your glory.'
      ),
      situational(
        'SURRENDER',
        'I lay my plans down. [VS:Proverbs 3:5-6 (NIV)] Trust in the Lord with all your heart and lean not on your own understanding; in all your ways submit to him [VE]. Direct my paths.'
      ),
      situational(
        'GROWTH',
        'Shape me in this season. [VS:Philippians 1:6 (NIV)] He who began a good work in you will carry it on to completion [VE]. I open my hands to Your refining love.'
      ),
      {
        moods: ALL_MOODS,
        text: 'I dedicate this day to You—my attention, my choices, and my love.',
      },
    ],
    'The Acknowledgment': [
      situational(
        'CONFESSION',
        'Father, I agree with You about my sin. [VS:1 John 1:9 (NIV)] If we confess our sins, he is faithful and just and will forgive us our sins [VE]. I bring what I have minimized or hidden into Your light.'
      ),
      {
        moods: ALL_MOODS,
        text: 'I name the distance I have allowed—without excuse—and turn my face toward Your mercy.',
      },
    ],
    'The Repentance': [
      {
        moods: [M.General],
        situations: ['CONFESSION'],
        text: 'I stop hiding and come honestly before Your holiness. [VS:1 John 1:9 (NIV)] If we confess our sins, he is faithful and just and will forgive us our sins and purify us from all unrighteousness [VE]. I turn away from [UI] and toward Your light.',
      },
      situational(
        'CONFESSION',
        'Have mercy on me. [VS:Psalm 51:10 (NIV)] Create in me a pure heart, O God, and renew a steadfast spirit within me [VE]. I want to walk in truth with You.'
      ),
      {
        moods: ALL_MOODS,
        text: 'I turn from what grieves You; soften my heart and lead me in Your way.',
      },
    ],
    'The Restoration': [
      situational(
        'CONFESSION',
        'Restore the joy of Your salvation. [VS:Psalm 51:12 (NIV)] Restore to me the joy of your salvation and grant me a willing spirit [VE]. Make me whole again in You.'
      ),
      {
        moods: ALL_MOODS,
        text: 'Bind up what is broken; let Your kindness lead me forward in freedom.',
      },
    ],
    'The Question': [
      situational(
        'GUIDANCE',
        'I need wisdom. [VS:Psalm 25:4-5 (NIV)] Show me your ways, Lord, teach me your paths. Guide me in your truth and teach me [VE]. What is the next faithful step?'
      ),
      {
        moods: ALL_MOODS,
        text: 'I bring my uncertainty before You and ask for clarity that honors Your will.',
      },
    ],
    'The Listening': [
      situational(
        'GUIDANCE',
        'Quiet my soul to hear You. [VS:Psalm 46:10 (NIV)] Be still, and know that I am God [VE]. I wait in stillness for Your voice.'
      ),
      situational(
        'COMFORT',
        'Hold me while I listen. [VS:Isaiah 41:10 (NIV)] Do not fear, for I am with you; do not be dismayed, for I am your God [VE]. I receive Your nearness.'
      ),
      situational(
        'SUFFERING',
        'In pain I stay near You. [VS:Psalm 62:5 (NIV)] Yes, my soul, find rest in God; my hope comes from him [VE]. I will not rush away from Your presence.'
      ),
      situational(
        'GROWTH',
        'Teach me in the quiet. [VS:John 16:13 (NIV)] The Spirit of truth will guide you into all the truth [VE]. I am listening for what You want to form in me.'
      ),
      {
        moods: ALL_MOODS,
        text: 'I make space—breath, silence, attention—to notice what You are doing.',
      },
    ],
    'The Cry': [
      situational(
        'TROUBLE',
        'Hear my trouble, O Lord. [VS:Psalm 61:2 (NIV)] From the ends of the earth I call to you, I call as my heart grows faint [VE]. I pour out what I cannot carry alone.'
      ),
      situational(
        'INTERCESSION',
        'I cry out for those I love. [VS:James 5:16 (NIV)] The prayer of a righteous person is powerful and effective [VE]. Move on their behalf, Lord.'
      ),
      situational(
        'SUFFERING',
        'How long, O Lord? [VS:Psalm 13:1-2 (NIV)] How long must I wrestle with my thoughts and day after day have sorrow in my heart? [VE] I bring my ache without polishing it.'
      ),
      {
        moods: ALL_MOODS,
        text: 'From the depth of what I feel, I call to You—honest, raw, trusting that You hear.',
      },
    ],
    'The Trust': [
      situational(
        'GUIDANCE',
        'I will trust You with the path I cannot see. [VS:Proverbs 16:9 (NIV)] In their hearts humans plan their course, but the Lord establishes their steps [VE].'
      ),
      situational(
        'TROUBLE',
        'When I cannot steady myself, You are my refuge. [VS:Psalm 46:1 (NIV)] God is our refuge and strength, an ever-present help in trouble [VE].'
      ),
      situational(
        'PETITION',
        'I trust You with this request. [VS:Philippians 4:6-7 (NIV)] Present your requests to God. And the peace of God will guard your hearts [VE].'
      ),
      situational(
        'COMFORT',
        'Under Your wings I find refuge. [VS:Psalm 91:4 (NIV)] He will cover you with his feathers, and under his wings you will find refuge [VE].'
      ),
      situational(
        'INTERCESSION',
        'I trust Your heart for those I pray for. [VS:Romans 8:26-27 (NIV)] The Spirit intercedes for God’s people [VE].'
      ),
      situational(
        'SURRENDER',
        'I trust You more than my own understanding. [VS:Psalm 9:10 (NIV)] Those who know your name trust in you, for you, Lord, have never forsaken those who seek you [VE].'
      ),
      situational(
        'SUFFERING',
        'I anchor in Your faithfulness. [VS:2 Corinthians 4:16-17 (NIV)] Though outwardly we are wasting away, inwardly we are being renewed day by day [VE].'
      ),
      {
        moods: ALL_MOODS,
        text: 'I place my weight on You again—not on my fear, not on my control.',
      },
    ],
  },
};
