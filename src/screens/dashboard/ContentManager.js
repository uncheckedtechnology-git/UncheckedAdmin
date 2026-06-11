// src/screens/dashboard/ContentManager.js
import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Alert,
  FlatList,
} from "react-native";
import { db } from "../../config/firebase";
import { doc, getDoc, setDoc, serverTimestamp } from "firebase/firestore";
import AdminAuthModal from "../../components/AdminAuthModal";

// ─── ADMIN ROLES ─────────────────────────────────────────────────────────────
// const ADMIN_ROLES = [
//   { id: 'admin', label: 'Admin (You)', password: 'admin123' },
//   { id: 'intern1', label: 'Intern 1', password: 'intern1pass' },
//   { id: 'intern2', label: 'Intern 2', password: 'intern2pass' },
//   { id: 'intern3', label: 'Intern 3', password: 'intern3pass' },
// ];

// ─── DEFAULT CONTENT ─────────────────────────────────────────────────────────
const DEFAULT_CONTENT = {
  topGenders: [
    { id: "man", label: "Man" },
    { id: "woman", label: "Woman" },
    { id: "trans", label: "Trans" },
  ],

  otherGenders: [
    { id: "non_binary", label: "Non-binary" },
    { id: "genderfluid", label: "Genderfluid" },
    { id: "agender", label: "Agender" },
    { id: "bigender", label: "Bigender" },
    { id: "pangender", label: "Pangender" },
    { id: "two_spirit", label: "Two-Spirit" },
    { id: "demiboy", label: "Demiboy" },
    { id: "demigirl", label: "Demigirl" },
    { id: "androgyne", label: "Androgyne" },
    { id: "genderqueer", label: "Genderqueer" },
    { id: "questioning", label: "Questioning" },
    { id: "intersex", label: "Intersex" },
    { id: "prefer_not_to_say", label: "Prefer not to say" },
  ],

  // concernComfortPairs: [
  //   { id: 'introvert', selfLabel: 'Introverted', okayLabel: 'Okay with introverts' },
  //   { id: 'overthinker', selfLabel: 'Overthinker', okayLabel: 'Okay with overthinkers' },
  //   { id: 'career_focused', selfLabel: 'Career-focused', okayLabel: 'Okay with career-focused people' },
  //   { id: 'financially_unstable', selfLabel: 'Financially unstable', okayLabel: 'Okay with financial instability' },
  //   { id: 'family_oriented', selfLabel: 'Family-oriented', okayLabel: 'Okay with family-oriented people' },
  //   { id: 'short_height', selfLabel: 'Short height', okayLabel: 'Okay with height differences' },
  //   { id: 'shy', selfLabel: 'Shy personality', okayLabel: 'Okay with shy people' },
  //   { id: 'social_anxiety', selfLabel: 'Social anxiety', okayLabel: 'Okay with social anxiety' },
  //   { id: 'plus_sized', selfLabel: 'Plus-sized', okayLabel: 'Okay with plus-sized people' },
  //   { id: 'emotional', selfLabel: 'Emotionally sensitive', okayLabel: 'Okay with emotional people' },
  //   { id: 'dark_complexion', selfLabel: 'Dark complexion', okayLabel: 'Okay with different skin tones' },
  //   { id: 'loud', selfLabel: 'Loud personality', okayLabel: 'Okay with loud personalities' },
  //   { id: 'homebody', selfLabel: 'Homebody', okayLabel: 'Okay with homebodies' },
  //   { id: 'workaholic', selfLabel: 'Workaholic', okayLabel: 'Okay with workaholics' },
  //   { id: 'too_honest', selfLabel: 'Too honest/blunt', okayLabel: 'Okay with blunt people' },
  //   { id: 'divorced', selfLabel: 'Divorced', okayLabel: 'Okay with divorced people' },
  //   { id: 'single_parent', selfLabel: 'Single parent', okayLabel: 'Okay with single parents' },
  //   { id: 'age_gap', selfLabel: 'Age gap concern', okayLabel: 'Okay with age differences' },
  //   { id: 'religious', selfLabel: 'Very religious', okayLabel: 'Okay with religious people' },
  //   { id: 'non_drinker', selfLabel: 'Non-drinker', okayLabel: 'Okay with non-drinkers' },
  // ],

  concernComfortPairs: [
    { id: "introvert", selfLabel: "Introvert", okayLabel: "Introverts" },
    { id: "extrovert", selfLabel: "Extrovert", okayLabel: "Extroverts" },

    {
      id: "overthinking",
      selfLabel: "Overthinking",
      okayLabel: "Overthinkers",
    },
    { id: "anxiety", selfLabel: "Anxiety", okayLabel: "Anxious people" },
    {
      id: "social_anxiety",
      selfLabel: "Social anxiety",
      okayLabel: "Socially anxious people",
    },

    {
      id: "insecure_sometimes",
      selfLabel: "Insecure sometimes",
      okayLabel: "Insecurity sometimes",
    },
    {
      id: "jealous_sometimes",
      selfLabel: "Jealous sometimes",
      okayLabel: "Jealousy sometimes",
    },

    {
      id: "attachment_issues",
      selfLabel: "Attachment issues",
      okayLabel: "Attachment issues",
    },
    {
      id: "avoidant_vibe",
      selfLabel: "Avoidant vibe",
      okayLabel: "Avoidant personalities",
    },

    {
      id: "people_pleaser",
      selfLabel: "People pleaser",
      okayLabel: "People pleasers",
    },

    { id: "workaholic", selfLabel: "Workaholic", okayLabel: "Workaholics" },

    { id: "mood_swings", selfLabel: "Mood swings", okayLabel: "Mood swings" },

    {
      id: "trust_issues",
      selfLabel: "Trust issues",
      okayLabel: "Trust issues",
    },

    {
      id: "low_patience",
      selfLabel: "Low patience",
      okayLabel: "Low patience",
    },

    {
      id: "fear_of_rejection",
      selfLabel: "Fear of rejection",
      okayLabel: "Fear of rejection",
    },

    {
      id: "commitment_anxiety",
      selfLabel: "Commitment anxiety",
      okayLabel: "Commitment anxiety",
    },

    {
      id: "bad_at_expressing_feelings",
      selfLabel: "Bad at expressing feelings",
      okayLabel: "Difficulty expressing feelings",
    },

    {
      id: "gets_bored_easily",
      selfLabel: "Gets bored easily",
      okayLabel: "People who get bored easily",
    },

    {
      id: "needs_reassurance",
      selfLabel: "Needs reassurance",
      okayLabel: "Reassurance needs",
    },

    {
      id: "social_battery_low",
      selfLabel: "Social battery low",
      okayLabel: "Low social battery",
    },

    {
      id: "too_blunt",
      selfLabel: "Too blunt sometimes",
      okayLabel: "Blunt personalities",
    },

    {
      id: "easily_distracted",
      selfLabel: "Easily distracted",
      okayLabel: "Distracted personalities",
    },

    {
      id: "sensitive_to_criticism",
      selfLabel: "Sensitive to criticism",
      okayLabel: "Sensitivity to criticism",
    },

    {
      id: "wants_control",
      selfLabel: "Wants control",
      okayLabel: "Controlling tendencies",
    },

    {
      id: "overly_independent",
      selfLabel: "Overly independent",
      okayLabel: "Independent personalities",
    },

    {
      id: "conflict_avoider",
      selfLabel: "Conflict avoider",
      okayLabel: "Conflict avoiders",
    },

    {
      id: "gets_attached_fast",
      selfLabel: "Gets attached fast",
      okayLabel: "Fast attachment",
    },

    {
      id: "emotionally_sensitive",
      selfLabel: "Emotionally sensitive",
      okayLabel: "Sensitive people",
    },

    { id: "clingy", selfLabel: "Clingy", okayLabel: "Clingy personalities" },

    { id: "dry_texter", selfLabel: "Dry texter", okayLabel: "Dry texters" },

    {
      id: "slow_replier",
      selfLabel: "Slow replier",
      okayLabel: "Slow repliers",
    },

    {
      id: "late_replies",
      selfLabel: "Late replies",
      okayLabel: "Late replies",
    },

    {
      id: "bad_communication_skills",
      selfLabel: "Bad communication skills",
      okayLabel: "Poor communication",
    },

    {
      id: "emotionally_unavailable",
      selfLabel: "Emotionally unavailable",
      okayLabel: "Emotionally unavailable people",
    },

    {
      id: "mixed_signals",
      selfLabel: "Mixed signals",
      okayLabel: "Mixed signals",
    },

    {
      id: "hard_to_open_up",
      selfLabel: "Hard to open up",
      okayLabel: "People who open up slowly",
    },

    {
      id: "ghosting_history",
      selfLabel: "Ghosting history",
      okayLabel: "People with ghosting history",
    },

    {
      id: "career_first",
      selfLabel: "Career-first",
      okayLabel: "Career-focused people",
    },

    {
      id: "family_first",
      selfLabel: "Family-first",
      okayLabel: "Family-oriented people",
    },

    {
      id: "busy_schedule",
      selfLabel: "Busy schedule",
      okayLabel: "Busy schedules",
    },

    {
      id: "living_with_parents",
      selfLabel: "Living with parents",
      okayLabel: "Living with parents",
    },

    {
      id: "independent_living",
      selfLabel: "Independent living",
      okayLabel: "Independent lifestyles",
    },

    {
      id: "financially_unstable",
      selfLabel: "Financially unstable",
      okayLabel: "Financial instability",
    },

    { id: "low_income", selfLabel: "Low income", okayLabel: "Low income" },

    {
      id: "high_income",
      selfLabel: "High income",
      okayLabel: "High income differences",
    },

    {
      id: "different_family_background",
      selfLabel: "Different family background",
      okayLabel: "Different family backgrounds",
    },

    {
      id: "different_religion",
      selfLabel: "Different religion",
      okayLabel: "Different religions",
    },

    {
      id: "different_politics",
      selfLabel: "Different politics",
      okayLabel: "Different political views",
    },

    {
      id: "short_height",
      selfLabel: "Short height",
      okayLabel: "Height differences",
    },

    {
      id: "plus_sized",
      selfLabel: "Plus-sized",
      okayLabel: "Plus-sized people",
    },

    {
      id: "dark_complexion",
      selfLabel: "Dark complexion",
      okayLabel: "Different skin tones",
    },

    {
      id: "fair_complexion",
      selfLabel: "Fair complexion/skin tone",
      okayLabel: "Fair skin tones",
    },

    { id: "smoking", selfLabel: "Smoking", okayLabel: "Smoking" },

    { id: "drinking", selfLabel: "Drinking", okayLabel: "Drinking" },

    {
      id: "party_lifestyle",
      selfLabel: "Party lifestyle",
      okayLabel: "Party lifestyles",
    },

    { id: "homebody", selfLabel: "Homebody", okayLabel: "Homebodies" },

    { id: "night_owl", selfLabel: "Night owl", okayLabel: "Night owls" },

    {
      id: "early_sleeper",
      selfLabel: "Early sleeper",
      okayLabel: "Early sleepers",
    },

    {
      id: "gym_fitness_focused",
      selfLabel: "Gym/fitness focused",
      okayLabel: "Fitness-focused lifestyles",
    },

    {
      id: "no_gym_fitness",
      selfLabel: "No gym/fitness",
      okayLabel: "Non-fitness lifestyles",
    },

    {
      id: "long_distance",
      selfLabel: "Long distance",
      okayLabel: "Long-distance relationships",
    },

    {
      id: "traveling_often",
      selfLabel: "Travels often",
      okayLabel: "Frequent travelers",
    },

    { id: "pet_parent", selfLabel: "Pet parent", okayLabel: "Pet parents" },

    {
      id: "messy_room",
      selfLabel: "Messy room",
      okayLabel: "Messy lifestyles",
    },

    { id: "clean_freak", selfLabel: "Clean freak", okayLabel: "Clean freaks" },

    {
      id: "always_busy",
      selfLabel: "Always busy",
      okayLabel: "Busy lifestyles",
    },

    {
      id: "needs_space",
      selfLabel: "Needs space",
      okayLabel: "People needing personal space",
    },

    {
      id: "calls_over_texts",
      selfLabel: "Calls over texts",
      okayLabel: "Calling over texting",
    },

    {
      id: "texts_over_calls",
      selfLabel: "Texts over calls",
      okayLabel: "Texting over calling",
    },

    { id: "kids_now", selfLabel: "Kids now", okayLabel: "Having kids now" },

    {
      id: "kids_later",
      selfLabel: "Kids later",
      okayLabel: "Having kids later",
    },

    { id: "no_kids", selfLabel: "No kids", okayLabel: "No kids preference" },
  ],

  prompts: [
    "My toxic trait is…",
    "I'll fall for you if…",
    "Typical Sunday for me…",
    "Biggest green flag…",
    "The way to win me over…",
    "My love language is…",
    "I get irrationally annoyed when…",
    "Two truths and a lie…",
    "We'd get along if…",
    "Change my mind about…",
    "Most spontaneous thing I've done…",
    "I'm looking for someone who…",
    "Biggest life plot twist…",
    "My most controversial opinion…",
    "The best way to ask me out is…",
  ],

  vibeTopics: [
    { id: "spotify_playlists", label: "Spotify playlists" },
    { id: "coffee_dates", label: "Coffee dates" },
    { id: "concerts", label: "Concerts" },
    { id: "dancing", label: "Dancing" },
    { id: "deep_talks", label: "Deep talks" },
    { id: "gym", label: "Gym" },
    { id: "late_night_drives", label: "Late night drives" },
    { id: "fashion", label: "Fashion" },
    { id: "ac_temperature_wars", label: "AC temperature wars" },
    { id: "chaos_energy", label: "Chaos energy" },
    { id: "memes", label: "Memes" },
    { id: "anime", label: "Anime" },
    { id: "photography", label: "Photography" },
    { id: "traveling", label: "Traveling" },
    { id: "books", label: "Books" },
    { id: "movies", label: "Movies" },
    { id: "food_hunting", label: "Food hunting" },
    { id: "sunsets", label: "Sunsets" },
    { id: "night_owls", label: "Night owls" },
    { id: "morning_runs", label: "Morning runs" },
    { id: "startups", label: "Startups" },
    { id: "art", label: "Art" },
    { id: "poetry", label: "Poetry" },
    { id: "gaming", label: "Gaming" },
    { id: "cooking", label: "Cooking" },
  ],

  intentOthers: [
    { label: "Travel Partner", emoji: "✈️" },
    { label: "Gym Buddy", emoji: "💪" },
    { label: "Study Partner", emoji: "📚" },
    { label: "Emotional Support", emoji: "🤝" },
    { label: "Creative Collaborations", emoji: "🎨" },
    { label: "Networking", emoji: "💼" },
    { label: "Language Exchange", emoji: "🗣️" },
    { label: "Movie Buddy", emoji: "🎬" },
    { label: "Food Explorer", emoji: "🍜" },
    { label: "Adventure Partner", emoji: "🏔️" },
  ],
  dictionaryWords: [
    {
      term: "Ghosting",
      meaning: "Suddenly cutting off all communication without explanation",
      category: "behavior",
    },
    {
      term: "Breadcrumbing",
      meaning:
        "Sending occasional messages to keep someone interested with no real commitment",
      category: "behavior",
    },
    {
      term: "Orbiting",
      meaning:
        "Watching someone's social media after a breakup without contacting them",
      category: "behavior",
    },
    {
      term: "Love Bombing",
      meaning:
        "Overwhelming someone with affection early in a relationship as a manipulation tactic",
      category: "red_flag",
    },
    {
      term: "Situationship",
      meaning: "A romantic relationship without clear definition or labels",
      category: "relationship",
    },
    {
      term: "Delulu",
      meaning:
        "Short for delusional — having unrealistic expectations about a romantic situation",
      category: "slang",
    },
    {
      term: "Soft Launch",
      meaning:
        "Subtly introducing a new partner on social media without fully revealing the relationship",
      category: "behavior",
    },
    {
      term: "Beige Flag",
      meaning: "A quirky neutral trait — neither a red flag nor a green flag",
      category: "flag",
    },
    {
      term: "Slow Fade",
      meaning:
        "Gradually reducing contact to end a relationship without a direct conversation",
      category: "behavior",
    },
    {
      term: "Benching",
      meaning: "Keeping someone as a backup option while pursuing other people",
      category: "behavior",
    },
    {
      term: "Rizz",
      meaning: "Natural charm or ability to attract others effortlessly",
      category: "slang",
    },
    {
      term: "Cuffing Season",
      meaning:
        "Autumn/winter period when people seek committed relationships for warmth",
      category: "culture",
    },
  ],
  acronyms: [
    {
      term: "DTR",
      full: "Define The Relationship",
      meaning: "Having a talk to clarify relationship status",
    },
    {
      term: "FWB",
      full: "Friends With Benefits",
      meaning: "Physical relationship without commitment",
    },
    {
      term: "IMO",
      full: "In My Opinion",
      meaning: "Expressing a personal viewpoint",
    },
    {
      term: "IYKYK",
      full: "If You Know You Know",
      meaning: "A reference only certain people will understand",
    },
    {
      term: "LMK",
      full: "Let Me Know",
      meaning: "Tell me when you have an answer",
    },
    {
      term: "WYD",
      full: "What You Doing",
      meaning: "Casual check-in, often flirty",
    },
    {
      term: "OTP",
      full: "One True Pairing",
      meaning: "A couple you ship or root for",
    },
    {
      term: "NGL",
      full: "Not Gonna Lie",
      meaning: "Being honest about something",
    },
    { term: "HMU", full: "Hit Me Up", meaning: "Contact me / reach out" },
    {
      term: "IRL",
      full: "In Real Life",
      meaning: "Meeting in person as opposed to online",
    },
    {
      term: "TBH",
      full: "To Be Honest",
      meaning: "Used before sharing a frank opinion",
    },
    {
      term: "GRWM",
      full: "Get Ready With Me",
      meaning: "Content format showing someone preparing for a date",
    },
  ],
  communityTemplates: [
    { name: "Hiking Lovers", category: "Lifestyle", city: "Pan India" },
    { name: "Tech Community", category: "Career", city: "Pan India" },
    { name: "Music Festival Goers", category: "Music", city: "Pan India" },
    { name: "Book Club", category: "Lifestyle", city: "Pan India" },
    { name: "Startup Founders", category: "Career", city: "Pan India" },
    { name: "Night Cyclists", category: "Sports", city: "Pan India" },
    { name: "Foodies", category: "Food", city: "Pan India" },
    { name: "Art Enthusiasts", category: "Lifestyle", city: "Pan India" },
    { name: "Travel Buddies", category: "Travel", city: "Pan India" },
    { name: "Gym Community", category: "Sports", city: "Pan India" },
  ],
  dailyWordsQueue: [
    "Ghosting",
    "Breadcrumbing",
    "Orbiting",
    "Love Bombing",
    "Situationship",
    "Delulu",
    "Rizz",
    "Beige Flag",
    "Cuffing Season",
    "Soft Launch",
  ],
  intentSliderLabels: {
    hookups: "Hookups",
    friendship: "Friendship",
    longTerm: "Long-Term Relationship",
    marriage: "Marriage",
    others: "Others",
  },
};

const SECTIONS = [
  {
    key: "topGenders",
    label: "👤 Top Genders",
    desc: "Primary genders shown directly on onboarding",
    color: "#4ECDC4",
  },

  {
    key: "otherGenders",
    label: "🌈 Other Genders",
    desc: "Extended gender identities shown after tapping Others",
    color: "#9B5DE5",
  },

  {
    key: "concernComfortPairs",
    label: "🔗 Concern & Comfort Pairs",
    desc: "Linked pairs — same ID, different label per screen",
    color: "#E94560",
  },
  {
    key: "prompts",
    label: "✍️ Profile Prompts",
    desc: "Questions users answer on their profile",
    color: "#3A86FF",
  },
  {
    key: "vibeTopics",
    label: "⚡ Vibe Topics",
    desc: "Suggestions on the Vibe On screen",
    color: "#FF9F1C",
  },
  {
    key: "intentOthers",
    label: "🎯 Intent Others",
    desc: "Preset bubbles in the Others intent category",
    color: "#8338EC",
  },
  {
    key: "intentSliderLabels",
    label: "🎚️ Intent Slider Labels",
    desc: "Rename the 5 intent slider categories",
    color: "#06D6A0",
  },
  {
    key: "dictionaryWords",
    label: "📖 Dictionary Words",
    desc: "Dating terms with meanings",
    color: "#118AB2",
  },
  {
    key: "acronyms",
    label: "🔤 Acronyms",
    desc: "Texting and dating acronyms with full forms",
    color: "#06D6A0",
  },
  {
    key: "communityTemplates",
    label: "👥 Community Templates",
    desc: "Preset community types (separate from live Communities)",
    color: "#EF476F",
  },
  {
    key: "dailyWordsQueue",
    label: "📅 Daily Words Queue",
    desc: "Words pushed daily via notification",
    color: "#FFD166",
  },
];

// // ─── ADMIN AUTH MODAL ────────────────────────────────────────────────────────
// function AdminAuthModal({ visible, onSuccess, onCancel }) {
//   const [selectedRole, setSelectedRole] = useState(null);
//   const [password, setPassword] = useState('');
//   const [error, setError] = useState('');

//   const handleVerify = () => {
//     if (!selectedRole) { setError('Please select your role.'); return; }
//     const role = ADMIN_ROLES.find(r => r.id === selectedRole);
//     if (role.password !== password) { setError('Incorrect password. Try again.'); return; }
//     setError('');
//     setPassword('');
//     setSelectedRole(null);
//     onSuccess(role);
//   };

//   const handleCancel = () => {
//     setPassword('');
//     setSelectedRole(null);
//     setError('');
//     onCancel();
//   };

//   return (
//     <Modal visible={visible} transparent animationType="fade">
//       <View style={authStyles.overlay}>
//         <View style={authStyles.modal}>
//           <Text style={authStyles.title}>🔐 Confirm Save</Text>
//           <Text style={authStyles.subtitle}>Who is making this change?</Text>

//           <View style={authStyles.roles}>
//             {ADMIN_ROLES.map(role => (
//               <TouchableOpacity
//                 key={role.id}
//                 style={[authStyles.roleBtn, selectedRole === role.id && authStyles.roleBtnActive]}
//                 onPress={() => { setSelectedRole(role.id); setError(''); }}
//               >
//                 <Text style={[authStyles.roleBtnText, selectedRole === role.id && authStyles.roleBtnTextActive]}>
//                   {role.label}
//                 </Text>
//               </TouchableOpacity>
//             ))}
//           </View>

//           {selectedRole && (
//             <TextInput
//               style={authStyles.passwordInput}
//               placeholder="Enter your password"
//               placeholderTextColor="#AAA"
//               secureTextEntry
//               value={password}
//               onChangeText={(v) => { setPassword(v); setError(''); }}
//               autoFocus
//             />
//           )}

//           {error ? <Text style={authStyles.error}>{error}</Text> : null}

//           <View style={authStyles.btnRow}>
//             <TouchableOpacity style={authStyles.cancelBtn} onPress={handleCancel}>
//               <Text style={authStyles.cancelBtnText}>Cancel</Text>
//             </TouchableOpacity>
//             <TouchableOpacity style={authStyles.confirmBtn} onPress={handleVerify}>
//               <Text style={authStyles.confirmBtnText}>Confirm Save</Text>
//             </TouchableOpacity>
//           </View>
//         </View>
//       </View>
//     </Modal>
//   );
// }

// const authStyles = StyleSheet.create({
//   overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', alignItems: 'center', padding: 24 },
//   modal: { backgroundColor: '#FFF', borderRadius: 20, padding: 24, width: '100%', maxWidth: 400 },
//   title: { fontSize: 20, fontWeight: '800', color: '#1A1A2E', textAlign: 'center', marginBottom: 4 },
//   subtitle: { fontSize: 14, color: '#888', textAlign: 'center', marginBottom: 20 },
//   roles: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
//   roleBtn: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: 1, borderColor: '#DDD', backgroundColor: '#F8F8F8' },
//   roleBtnActive: { backgroundColor: '#1A1A2E', borderColor: '#1A1A2E' },
//   roleBtnText: { fontSize: 13, color: '#666', fontWeight: '600' },
//   roleBtnTextActive: { color: '#FFF' },
//   passwordInput: { backgroundColor: '#F5F5F5', borderRadius: 12, paddingHorizontal: 16, paddingVertical: 12, fontSize: 15, color: '#1A1A2E', marginBottom: 8, borderWidth: 1, borderColor: '#EEE' },
//   error: { color: '#E94560', fontSize: 13, marginBottom: 8, textAlign: 'center' },
//   btnRow: { flexDirection: 'row', gap: 10, marginTop: 8 },
//   cancelBtn: { flex: 1, padding: 14, borderRadius: 12, borderWidth: 1, borderColor: '#DDD', alignItems: 'center' },
//   cancelBtnText: { color: '#888', fontSize: 14, fontWeight: '600' },
//   confirmBtn: { flex: 1, padding: 14, borderRadius: 12, backgroundColor: '#E94560', alignItems: 'center' },
//   confirmBtnText: { color: '#FFF', fontSize: 14, fontWeight: '700' },
// });

// ─── MULTI-FIELD FORM ────────────────────────────────────────────────────────
function AddItemForm({ activeSection, onAdd }) {
  const [fields, setFields] = useState({});
  const [showAuthModal, setShowAuthModal] = useState(false);

  const setField = (key, val) => setFields((prev) => ({ ...prev, [key]: val }));

  const handleAdd = () => {
    if (activeSection === "topGenders" || activeSection === "otherGenders") {
      if (!fields.label?.trim()) {
        Alert.alert("Required", "Gender label is required.");
        return;
      }

      const id = fields.id?.trim()
        ? fields.id.trim().toLowerCase()
        : fields.label
            .trim()
            .toLowerCase()
            .replace(/\s+/g, "_")
            .replace(/[^a-z0-9_]/g, "");

      onAdd({
        id,
        label: fields.label.trim(),
      });

      setFields({});
      return;
    }

    if (activeSection === "concernComfortPairs") {
      if (!fields.selfLabel?.trim() || !fields.okayLabel?.trim()) {
        Alert.alert(
          "Required",
          "Both Self Label and Okay With Label are required.",
        );
        return;
      }
      const id = fields.id?.trim()
        ? fields.id
            .trim()
            .toLowerCase()
            .replace(/\s+/g, "_")
            .replace(/[^a-z0-9_]/g, "")
        : fields.selfLabel
            .trim()
            .toLowerCase()
            .replace(/\s+/g, "_")
            .replace(/[^a-z0-9_]/g, "");
      onAdd({
        id,
        selfLabel: fields.selfLabel.trim(),
        okayLabel: fields.okayLabel.trim(),
      });
      setFields({});
      return;
    }

    if (activeSection === "vibeTopics") {
      if (!fields.label?.trim()) {
        Alert.alert("Required", "Topic label is required.");
        return;
      }

      const id = fields.id?.trim()
        ? fields.id.trim().toLowerCase()
        : fields.label
            .trim()
            .toLowerCase()
            .replace(/\s+/g, "_")
            .replace(/[^a-z0-9_]/g, "");

      onAdd({
        id,
        label: fields.label.trim(),
      });

      setFields({});
      return;
    }

    if (activeSection === "dictionaryWords") {
      if (!fields.term?.trim() || !fields.meaning?.trim()) {
        Alert.alert("Required", "Term and Meaning are required.");
        return;
      }
      onAdd({
        term: fields.term.trim(),
        meaning: fields.meaning.trim(),
        category: fields.category?.trim() || "general",
      });
      setFields({});
      return;
    }

    if (activeSection === "acronyms") {
      if (!fields.term?.trim() || !fields.full?.trim()) {
        Alert.alert("Required", "Term and Full Form are required.");
        return;
      }
      onAdd({
        term: fields.term.trim(),
        full: fields.full.trim(),
        meaning: fields.meaning?.trim() || "",
      });
      setFields({});
      return;
    }

    if (activeSection === "intentOthers") {
      if (!fields.label?.trim()) {
        Alert.alert("Required", "Label is required.");
        return;
      }
      onAdd({ label: fields.label.trim(), emoji: fields.emoji?.trim() || "•" });
      setFields({});
      return;
    }

    if (activeSection === "communityTemplates") {
      if (!fields.name?.trim()) {
        Alert.alert("Required", "Community name is required.");
        return;
      }
      onAdd({
        name: fields.name.trim(),
        category: fields.category?.trim() || "Lifestyle",
        city: fields.city?.trim() || "Pan India",
      });
      setFields({});
      return;
    }

    if (activeSection === "intentSliderLabels") {
      Alert.alert(
        "Info",
        "Edit the slider labels directly in the fields below the list.",
      );
      return;
    }

    // Simple string
    if (!fields.value?.trim()) {
      Alert.alert("Required", "Please enter a value.");
      return;
    }
    onAdd(fields.value.trim());
    setFields({});
  };

  const inputStyle = formStyles.input;

  const renderFields = () => {
    switch (activeSection) {
      case "topGenders":
      case "otherGenders":
        return (
          <>
            <Text style={formStyles.formTitle}>Add Gender</Text>

            <TextInput
              style={inputStyle}
              placeholder="Unique ID (optional)"
              value={fields.id || ""}
              onChangeText={(v) => setField("id", v)}
              placeholderTextColor="#AAA"
              autoCapitalize="none"
            />

            <TextInput
              style={inputStyle}
              placeholder="Gender Label *"
              value={fields.label || ""}
              onChangeText={(v) => setField("label", v)}
              placeholderTextColor="#AAA"
            />
          </>
        );

      case "vibeTopics":
        return (
          <>
            <Text style={formStyles.formTitle}>Add Vibe Topic</Text>

            <TextInput
              style={inputStyle}
              placeholder="Unique ID (optional)"
              value={fields.id || ""}
              onChangeText={(v) => setField("id", v)}
              placeholderTextColor="#AAA"
              autoCapitalize="none"
            />

            <TextInput
              style={inputStyle}
              placeholder="Topic Label *"
              value={fields.label || ""}
              onChangeText={(v) => setField("label", v)}
              placeholderTextColor="#AAA"
            />
          </>
        );
      case "concernComfortPairs":
        return (
          <>
            <Text style={formStyles.formTitle}>Add Concern + Comfort Pair</Text>
            <TextInput
              style={inputStyle}
              placeholder="Unique ID (auto-generated if empty)"
              value={fields.id || ""}
              onChangeText={(v) => setField("id", v)}
              placeholderTextColor="#AAA"
              autoCapitalize="none"
            />
            <TextInput
              style={inputStyle}
              placeholder="Self Concern Label *  e.g. Introverted"
              value={fields.selfLabel || ""}
              onChangeText={(v) => setField("selfLabel", v)}
              placeholderTextColor="#AAA"
            />
            <TextInput
              style={inputStyle}
              placeholder="Okay With Label *  e.g. Okay with introverts"
              value={fields.okayLabel || ""}
              onChangeText={(v) => setField("okayLabel", v)}
              placeholderTextColor="#AAA"
            />
          </>
        );
      case "dictionaryWords":
        return (
          <>
            <Text style={formStyles.formTitle}>Add Dictionary Word</Text>
            <TextInput
              style={inputStyle}
              placeholder="Term *  e.g. Ghosting"
              value={fields.term || ""}
              onChangeText={(v) => setField("term", v)}
              placeholderTextColor="#AAA"
            />
            <TextInput
              style={[inputStyle, formStyles.multiline]}
              placeholder="Meaning *  e.g. Cutting off contact suddenly without explanation"
              value={fields.meaning || ""}
              onChangeText={(v) => setField("meaning", v)}
              placeholderTextColor="#AAA"
              multiline
              numberOfLines={2}
            />
            <TextInput
              style={inputStyle}
              placeholder="Category  e.g. behavior / slang / red_flag / culture"
              value={fields.category || ""}
              onChangeText={(v) => setField("category", v)}
              placeholderTextColor="#AAA"
              autoCapitalize="none"
            />
          </>
        );
      case "acronyms":
        return (
          <>
            <Text style={formStyles.formTitle}>Add Acronym</Text>
            <TextInput
              style={inputStyle}
              placeholder="Term *  e.g. DTR"
              value={fields.term || ""}
              onChangeText={(v) => setField("term", v)}
              placeholderTextColor="#AAA"
              autoCapitalize="characters"
            />
            <TextInput
              style={inputStyle}
              placeholder="Full Form *  e.g. Define The Relationship"
              value={fields.full || ""}
              onChangeText={(v) => setField("full", v)}
              placeholderTextColor="#AAA"
            />
            <TextInput
              style={inputStyle}
              placeholder="Meaning  e.g. Having a talk to clarify relationship status"
              value={fields.meaning || ""}
              onChangeText={(v) => setField("meaning", v)}
              placeholderTextColor="#AAA"
            />
          </>
        );
      case "intentOthers":
        return (
          <>
            <Text style={formStyles.formTitle}>Add Intent Option</Text>
            <TextInput
              style={inputStyle}
              placeholder="Label *  e.g. Travel Partner"
              value={fields.label || ""}
              onChangeText={(v) => setField("label", v)}
              placeholderTextColor="#AAA"
            />
            <TextInput
              style={inputStyle}
              placeholder="Emoji  e.g. ✈️"
              value={fields.emoji || ""}
              onChangeText={(v) => setField("emoji", v)}
              placeholderTextColor="#AAA"
            />
          </>
        );
      case "communityTemplates":
        return (
          <>
            <Text style={formStyles.formTitle}>Add Community Template</Text>
            <TextInput
              style={inputStyle}
              placeholder="Name *  e.g. Book Club"
              value={fields.name || ""}
              onChangeText={(v) => setField("name", v)}
              placeholderTextColor="#AAA"
            />
            <TextInput
              style={inputStyle}
              placeholder="Category  e.g. Lifestyle / Music / Sports"
              value={fields.category || ""}
              onChangeText={(v) => setField("category", v)}
              placeholderTextColor="#AAA"
            />
            <TextInput
              style={inputStyle}
              placeholder="City  e.g. Bangalore / Pan India"
              value={fields.city || ""}
              onChangeText={(v) => setField("city", v)}
              placeholderTextColor="#AAA"
            />
          </>
        );
      default:
        return (
          <>
            <Text style={formStyles.formTitle}>Add Item</Text>
            <TextInput
              style={inputStyle}
              placeholder="Enter value..."
              value={fields.value || ""}
              onChangeText={(v) => setField("value", v)}
              placeholderTextColor="#AAA"
            />
          </>
        );
    }
  };

  if (activeSection === "intentSliderLabels") return null;

  return (
    <View style={formStyles.container}>
      {renderFields()}
      <TouchableOpacity style={formStyles.addBtn} onPress={handleAdd}>
        <Text style={formStyles.addBtnText}>+ Add</Text>
      </TouchableOpacity>
    </View>
  );
}

const formStyles = StyleSheet.create({
  container: {
    backgroundColor: "#FFF",
    padding: 16,
    gap: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#EEE",
  },
  formTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: "#1A1A2E",
    marginBottom: 4,
  },
  input: {
    backgroundColor: "#F5F5F5",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: "#1A1A2E",
    borderWidth: 1,
    borderColor: "#EEE",
  },
  multiline: { minHeight: 60, textAlignVertical: "top" },
  addBtn: {
    backgroundColor: "#E94560",
    borderRadius: 10,
    padding: 12,
    alignItems: "center",
    marginTop: 4,
  },
  addBtnText: { color: "#FFF", fontSize: 14, fontWeight: "700" },
});

// ─── MAIN SCREEN ─────────────────────────────────────────────────────────────
export default function ContentManager() {
  const [content, setContent] = useState(DEFAULT_CONTENT);
  const [activeSection, setActiveSection] = useState("concernComfortPairs");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [pendingChanges, setPendingChanges] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);
  const [sliderLabels, setSliderLabels] = useState(
    DEFAULT_CONTENT.intentSliderLabels,
  );

  useEffect(() => {
    loadContent();
  }, []);

  const loadContent = async () => {
    try {
      const snap = await getDoc(doc(db, "config", "contentManager"));
      if (snap.exists()) {
        const loaded = { ...DEFAULT_CONTENT, ...snap.data().content };
        setContent(loaded);
        if (loaded.intentSliderLabels)
          setSliderLabels(loaded.intentSliderLabels);
      }
    } catch (e) {
      Alert.alert("Error", "Could not load content.");
    } finally {
      setLoading(false);
    }
  };

  const handleAddItem = (item) => {
    setContent((prev) => ({
      ...prev,
      [activeSection]: Array.isArray(prev[activeSection])
        ? [...prev[activeSection], item]
        : prev[activeSection],
    }));
    setPendingChanges(true);
    setShowAddForm(false);
  };

  const removeItem = (index) => {
    Alert.alert("Remove Item", "Remove this item?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Remove",
        style: "destructive",
        onPress: () => {
          setContent((prev) => ({
            ...prev,
            [activeSection]: prev[activeSection].filter((_, i) => i !== index),
          }));
          setPendingChanges(true);
        },
      },
    ]);
  };

  const handleSavePress = () => {
    if (!pendingChanges) {
      Alert.alert("No Changes", "Nothing to save.");
      return;
    }
    setShowAuthModal(true);
  };

  // const handleAuthSuccess = async (role) => {
  //   setShowAuthModal(false);
  //   setSaving(true);
  //   const finalContent = { ...content, intentSliderLabels: sliderLabels };
  //   try {
  //     await setDoc(doc(db, 'config', 'contentManager'), {
  //       content: finalContent,
  //       updatedAt: serverTimestamp(),
  //       updatedBy: role.id,
  //       updatedByLabel: role.label,
  //     });
  //     setContent(finalContent);
  //     setPendingChanges(false);
  //     Alert.alert('✅ Saved', `Content saved by ${role.label}. Main app updates instantly.`);
  //   } catch (e) {
  //     Alert.alert('Error', 'Could not save: ' + e.message);
  //   } finally {
  //     setSaving(false);
  //   }
  // };

  const handleSave = async (role) => {
    setShowAuthModal(false);
    setSaving(true);

    const finalContent = {
      ...content,
      intentSliderLabels: sliderLabels,
    };

    try {
      await setDoc(doc(db, "config", "contentManager"), {
        content: finalContent,
        updatedAt: serverTimestamp(),
        updatedBy: role.id,
        updatedByLabel: role.label,
      });

      setContent(finalContent);
      setPendingChanges(false);

      Alert.alert(
        "✅ Saved",
        `Content saved by ${role.label}. Main app updates instantly.`,
      );
    } catch (e) {
      Alert.alert("Error", "Could not save: " + e.message);
    } finally {
      setSaving(false);
    }
  };

  const activeColor =
    SECTIONS.find((s) => s.key === activeSection)?.color || "#E94560";
  const activeSectionData = content[activeSection];

  const renderItem = ({ item, index }) => {
    const renderContent = () => {
      if (activeSection === "vibeTopics") {
        return (
          <View style={{ flex: 1 }}>
            <Text style={styles.itemText}>{item.label}</Text>

            <Text style={styles.itemSubText}>ID: {item.id}</Text>
          </View>
        );
      }
      if (activeSection === "topGenders" || activeSection === "otherGenders") {
        return (
          <View style={{ flex: 1 }}>
            <Text style={styles.itemText}>{item.label}</Text>

            <Text style={styles.itemSubText}>ID: {item.id}</Text>
          </View>
        );
      }
      if (activeSection === "concernComfortPairs") {
        return (
          <View style={styles.pairCard}>
            <View style={styles.pairRow}>
              <View
                style={[styles.pairBadge, { backgroundColor: "#E9456015" }]}
              >
                <Text style={styles.pairBadgeLabel}>SELF CONCERN</Text>
                <Text style={[styles.pairBadgeText, { color: "#E94560" }]}>
                  {item.selfLabel}
                </Text>
              </View>
              <Text style={styles.pairArrow}>⟷</Text>
              <View
                style={[styles.pairBadge, { backgroundColor: "#06D6A015" }]}
              >
                <Text style={styles.pairBadgeLabel}>OKAY WITH</Text>
                <Text style={[styles.pairBadgeText, { color: "#06D6A0" }]}>
                  {item.okayLabel}
                </Text>
              </View>
            </View>
            <Text style={styles.pairId}>ID: {item.id}</Text>
          </View>
        );
      }
      if (activeSection === "dictionaryWords") {
        return (
          <View style={{ flex: 1 }}>
            <Text style={styles.itemText}>{item.term}</Text>
            <Text style={styles.itemSubText}>{item.meaning}</Text>
            <View
              style={[styles.catChip, { backgroundColor: activeColor + "20" }]}
            >
              <Text style={[styles.catChipText, { color: activeColor }]}>
                {item.category}
              </Text>
            </View>
          </View>
        );
      }
      if (activeSection === "acronyms") {
        return (
          <View style={{ flex: 1 }}>
            <Text style={styles.itemText}>
              {item.term} — {item.full}
            </Text>
            <Text style={styles.itemSubText}>{item.meaning}</Text>
          </View>
        );
      }
      if (activeSection === "intentOthers") {
        return (
          <Text style={styles.itemText}>
            {item.emoji} {item.label}
          </Text>
        );
      }
      if (activeSection === "communityTemplates") {
        return (
          <View style={{ flex: 1 }}>
            <Text style={styles.itemText}>{item.name}</Text>
            <Text style={styles.itemSubText}>
              {item.category} • {item.city}
            </Text>
          </View>
        );
      }
      return <Text style={styles.itemText}>{item}</Text>;
    };

    return (
      <View style={styles.itemRow}>
        <View
          style={[styles.itemIndex, { backgroundColor: activeColor + "20" }]}
        >
          <Text style={[styles.itemIndexText, { color: activeColor }]}>
            {index + 1}
          </Text>
        </View>
        <View style={{ flex: 1 }}>{renderContent()}</View>
        <TouchableOpacity
          style={styles.removeBtn}
          onPress={() => removeItem(index)}
        >
          <Text style={styles.removeBtnText}>✕</Text>
        </TouchableOpacity>
      </View>
    );
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#E94560" />
        <Text style={styles.loadingText}>Loading content...</Text>
      </View>
    );
  }

  return (
    <View style={styles.wrapper}>
      {/* <AdminAuthModal
        visible={showAuthModal}
        onSuccess={handleAuthSuccess}
        onCancel={() => setShowAuthModal(false)}
      /> */}

      <AdminAuthModal
        visible={showAuthModal}
        onCancel={() => setShowAuthModal(false)}
        onSuccess={(role) => {
          setShowAuthModal(false);
          handleSave(role);
        }}
      />

      {/* Section Tabs */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.tabsContainer}
        contentContainerStyle={styles.tabsContent}
      >
        {SECTIONS.map((section) => (
          <TouchableOpacity
            key={section.key}
            style={[
              styles.tab,
              activeSection === section.key && {
                backgroundColor: section.color,
                borderColor: section.color,
              },
            ]}
            onPress={() => {
              setActiveSection(section.key);
              setShowAddForm(false);
            }}
          >
            <Text
              style={[
                styles.tabText,
                activeSection === section.key && styles.tabTextActive,
              ]}
            >
              {section.label}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Section Info + Add Button */}
      <View style={styles.sectionHeader}>
        <View
          style={[styles.sectionAccent, { backgroundColor: activeColor }]}
        />
        <View style={{ flex: 1 }}>
          <Text style={styles.sectionTitle}>
            {SECTIONS.find((s) => s.key === activeSection)?.label}
          </Text>
          <Text style={styles.sectionDesc}>
            {SECTIONS.find((s) => s.key === activeSection)?.desc}
          </Text>
          <Text style={styles.sectionCount}>
            {Array.isArray(activeSectionData)
              ? activeSectionData.length
              : Object.keys(activeSectionData || {}).length}{" "}
            items
          </Text>
        </View>
        {activeSection !== "intentSliderLabels" && (
          <TouchableOpacity
            style={[
              styles.addToggleBtn,
              { backgroundColor: showAddForm ? "#EEE" : activeColor },
            ]}
            onPress={() => setShowAddForm(!showAddForm)}
          >
            <Text
              style={[
                styles.addToggleBtnText,
                { color: showAddForm ? "#888" : "#FFF" },
              ]}
            >
              {showAddForm ? "✕" : "+ Add"}
            </Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Add Form */}
      {showAddForm && (
        <AddItemForm activeSection={activeSection} onAdd={handleAddItem} />
      )}

      {/* Intent Slider Labels special editor */}
      {activeSection === "intentSliderLabels" ? (
        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16 }}>
          <Text style={styles.sliderNote}>
            These are the labels shown on the Intent Slider screen during
            onboarding. Rename them here.
          </Text>
          {Object.keys(sliderLabels).map((key) => (
            <View key={key} style={styles.sliderRow}>
              <View style={styles.sliderKeyBadge}>
                <Text style={styles.sliderKeyText}>{key}</Text>
              </View>
              <TextInput
                style={styles.sliderInput}
                value={sliderLabels[key]}
                onChangeText={(val) => {
                  setSliderLabels((prev) => ({ ...prev, [key]: val }));
                  setPendingChanges(true);
                }}
                placeholder={`Label for ${key}`}
                placeholderTextColor="#AAA"
              />
            </View>
          ))}
          <View style={{ height: 100 }} />
        </ScrollView>
      ) : (
        <FlatList
          data={Array.isArray(activeSectionData) ? activeSectionData : []}
          keyExtractor={(item, index) => `${activeSection}-${index}`}
          style={styles.list}
          contentContainerStyle={styles.listContent}
          renderItem={renderItem}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Text style={styles.emptyText}>
                No items yet. Tap + Add above.
              </Text>
            </View>
          }
        />
      )}

      {/* Pending + Save */}
      {pendingChanges && (
        <View style={styles.pendingBanner}>
          <Text style={styles.pendingText}>● Unsaved changes</Text>
        </View>
      )}

      <View style={styles.saveContainer}>
        <TouchableOpacity
          style={[styles.saveBtn, !pendingChanges && styles.saveBtnDisabled]}
          onPress={handleSavePress}
          disabled={saving}
        >
          {saving ? (
            <ActivityIndicator color="#FFF" />
          ) : (
            <Text style={styles.saveBtnText}>
              {pendingChanges ? "💾 Save All Content" : "✅ All Saved"}
            </Text>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { flex: 1, backgroundColor: "#F0F0F5" },
  loadingContainer: { flex: 1, justifyContent: "center", alignItems: "center" },
  loadingText: { marginTop: 12, color: "#888", fontSize: 14 },
  tabsContainer: {
    backgroundColor: "#FFF",
    borderBottomWidth: 1,
    borderBottomColor: "#EEE",
    maxHeight: 52,
  },
  tabsContent: { paddingHorizontal: 12, paddingVertical: 8, gap: 8 },
  tab: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#DDD",
    backgroundColor: "#FFF",
  },
  tabText: { fontSize: 12, color: "#666", fontWeight: "600" },
  tabTextActive: { color: "#FFF" },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: "#FFF",
    borderBottomWidth: 1,
    borderBottomColor: "#EEE",
    gap: 10,
  },
  sectionAccent: { width: 4, height: 40, borderRadius: 2 },
  sectionTitle: { fontSize: 14, fontWeight: "700", color: "#1A1A2E" },
  sectionDesc: { fontSize: 11, color: "#AAA", marginTop: 1 },
  sectionCount: { fontSize: 11, color: "#CCC", marginTop: 1 },
  addToggleBtn: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20 },
  addToggleBtnText: { fontSize: 13, fontWeight: "700" },
  list: { flex: 1 },
  listContent: { padding: 16, paddingBottom: 120 },
  itemRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFF",
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1,
    gap: 10,
  },
  itemIndex: {
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
  },
  itemIndexText: { fontSize: 12, fontWeight: "700" },
  itemText: { fontSize: 14, color: "#1A1A2E", fontWeight: "500" },
  itemSubText: { fontSize: 12, color: "#AAA", marginTop: 2 },
  removeBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "#FFF0F0",
    justifyContent: "center",
    alignItems: "center",
  },
  removeBtnText: { color: "#E94560", fontSize: 12, fontWeight: "700" },
  pairCard: { flex: 1 },
  pairRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  pairBadge: { flex: 1, borderRadius: 8, padding: 8 },
  pairBadgeLabel: {
    fontSize: 9,
    fontWeight: "800",
    color: "#AAA",
    letterSpacing: 0.8,
    marginBottom: 2,
  },
  pairBadgeText: { fontSize: 12, fontWeight: "600" },
  pairArrow: { fontSize: 14, color: "#CCC" },
  pairId: {
    fontSize: 10,
    color: "#CCC",
    marginTop: 4,
    fontFamily: "monospace",
  },
  catChip: {
    alignSelf: "flex-start",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 20,
    marginTop: 4,
  },
  catChipText: { fontSize: 10, fontWeight: "700" },
  emptyState: { padding: 40, alignItems: "center" },
  emptyText: { color: "#AAA", fontSize: 14 },
  pendingBanner: {
    marginHorizontal: 16,
    marginBottom: 4,
    backgroundColor: "#FF9F1C20",
    borderRadius: 8,
    padding: 8,
    borderLeftWidth: 3,
    borderLeftColor: "#FF9F1C",
  },
  pendingText: { color: "#FF9F1C", fontSize: 12, fontWeight: "600" },
  saveContainer: {
    padding: 16,
    backgroundColor: "#FFF",
    borderTopWidth: 1,
    borderTopColor: "#EEE",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 8,
  },
  saveBtn: {
    backgroundColor: "#E94560",
    padding: 16,
    borderRadius: 12,
    alignItems: "center",
  },
  saveBtnDisabled: { backgroundColor: "#CCC" },
  saveBtnText: { color: "#FFF", fontSize: 15, fontWeight: "700" },
  sliderNote: { fontSize: 13, color: "#888", marginBottom: 16, lineHeight: 18 },
  sliderRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFF",
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
    gap: 10,
  },
  sliderKeyBadge: {
    backgroundColor: "#1A1A2E",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  sliderKeyText: {
    color: "#FFF",
    fontSize: 11,
    fontWeight: "700",
    fontFamily: "monospace",
  },
  sliderInput: {
    flex: 1,
    backgroundColor: "#F5F5F5",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 14,
    color: "#1A1A2E",
  },
});
