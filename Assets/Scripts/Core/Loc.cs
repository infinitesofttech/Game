using System.Collections.Generic;
using UnityEngine;

namespace PatangKapoChe
{
    public enum Lang { English, Hindi, Gujarati }

    /// <summary>Tiny localization: English / Hindi / Gujarati. Persisted in PlayerPrefs.
    /// Hindi and Gujarati need a font containing those glyphs (assign GameUI.indicFont, e.g. Noto Sans Devanagari / Gujarati).</summary>
    public static class Loc
    {
        public static Lang Current
        {
            get => (Lang)PlayerPrefs.GetInt("lang", 0);
            set => PlayerPrefs.SetInt("lang", (int)value);
        }

        public static string NativeName(Lang l) => l == Lang.Hindi ? "हिन्दी" : l == Lang.Gujarati ? "ગુજરાતી" : "English";

        // key -> { en, hi, gu }
        static readonly Dictionary<string, string[]> T_ = new Dictionary<string, string[]>
        {
            ["title"] = new[] { "PATANG KAPO CHE", "पतंग कपो छे", "પતંગ કપો છે" },
            ["subtitle"] = new[] { "Uttarayan Kite Battle", "उत्तरायण पतंग युद्ध", "ઉત્તરાયણ પતંગ યુદ્ધ" },
            ["play"] = new[] { "PLAY", "खेलें", "રમો" },
            ["shop"] = new[] { "KITE SHOP", "पतंग दुकान", "પતંગ દુકાન" },
            ["missions"] = new[] { "MISSIONS", "मिशन", "મિશન" },
            ["back"] = new[] { "BACK", "वापस", "પાછળ" },
            ["offline"] = new[] { "Offline mode: rewards and shop need a connection.", "ऑफ़लाइन मोड: इनाम और दुकान के लिए इंटरनेट चाहिए।", "ઓફલાઇન મોડ: ઇનામ અને દુકાન માટે ઇન્ટરનેટ જોઈએ." },
            ["loading"] = new[] { "Loading...", "लोड हो रहा है...", "લોડ થઈ રહ્યું છે..." },
            ["error"] = new[] { "Error: ", "त्रुटि: ", "ભૂલ: " },
            ["buy"] = new[] { "BUY", "खरीदें", "ખરીદો" },
            ["equip"] = new[] { "EQUIP", "चुनें", "પસંદ કરો" },
            ["equipped"] = new[] { "EQUIPPED", "चुना हुआ", "પસંદ કરેલ" },
            ["locked"] = new[] { "LOCKED", "बंद", "બંધ" },
            ["unlock"] = new[] { "unlock Lv", "अनलॉक स्तर", "અનલોક સ્તર" },
            ["no_coins"] = new[] { "Not enough coins", "पर्याप्त सिक्के नहीं", "પૂરતા સિક્કા નથી" },
            ["coins"] = new[] { "Coins", "सिक्के", "સિક્કા" },
            ["level"] = new[] { "Lv", "स्तर", "સ્તર" },
            ["you"] = new[] { "YOU", "आप", "તમે" },
            ["foe"] = new[] { "FOE", "दुश्मन", "દુશ્મન" },
            ["reel"] = new[] { "REEL IN", "खींचें", "ખેંચો" },
            ["release"] = new[] { "RELEASE", "ढील दें", "ઢીલ આપો" },
            ["find"] = new[] { "FIND KITE", "पतंग ढूंढें", "પતંગ શોધો" },
            ["paused"] = new[] { "PAUSED", "रुका हुआ", "થોભાવ્યું" },
            ["resume"] = new[] { "RESUME", "जारी रखें", "ચાલુ રાખો" },
            ["quit"] = new[] { "QUIT TO HOME", "होम पर जाएं", "હોમ પર જાઓ" },
            ["win"] = new[] { "VO KAAPYO!", "वो काटा!", "વો કાપ્યો!" },
            ["lose"] = new[] { "KITE CUT", "पतंग कट गई", "પતંગ કપાઈ ગઈ" },
            ["rematch"] = new[] { "REMATCH", "फिर खेलें", "ફરી રમો" },
            ["home"] = new[] { "HOME", "होम", "હોમ" },
            ["calc"] = new[] { "Calculating rewards...", "इनाम गिने जा रहे हैं...", "ઇનામ ગણાય છે..." },
            ["no_reward"] = new[] { "Offline: no rewards earned.", "ऑफ़लाइन: कोई इनाम नहीं।", "ઓફલાઇન: કોઈ ઇનામ નથી." },
            ["daily"] = new[] { "DAILY REWARD", "दैनिक इनाम", "દૈનિક ઇનામ" },
            ["claim"] = new[] { "CLAIM", "लें", "મેળવો" },
            ["claimed"] = new[] { "CLAIMED", "ले लिया", "મેળવ્યું" },
            ["streak"] = new[] { "Day streak", "लगातार दिन", "સતત દિવસ" },
            ["m_play_3"] = new[] { "Play 3 matches", "3 मैच खेलें", "3 મેચ રમો" },
            ["m_win_1"] = new[] { "Win a match", "एक मैच जीतें", "એક મેચ જીતો" },
            ["m_cut_3"] = new[] { "Cut 3 kites", "3 पतंग काटें", "3 પતંગ કાપો" },
            ["m_catch_1"] = new[] { "Catch a loose kite", "कटी पतंग लूटें", "કપાયેલી પતંગ લૂંટો" },
            ["wind"] = new[] { "Wind", "हवा", "પવન" },
            ["alt"] = new[] { "Alt", "ऊंचाई", "ઊંચાઈ" },
            ["str"] = new[] { "String", "डोर", "દોરી" },
            ["tension"] = new[] { "Tension", "तनाव", "તણાવ" },
            ["score"] = new[] { "Score", "अंक", "ગુણ" },
            ["cuts"] = new[] { "Cuts", "कटे", "કપાયા" },
            ["catches"] = new[] { "Catches", "लूटे", "લૂંટ્યા" },
            ["time"] = new[] { "Time", "समय", "સમય" },
        };

        public static string T(string key)
        {
            if (!T_.TryGetValue(key, out var v)) return key;
            string s = v[(int)Current];
            return string.IsNullOrEmpty(s) ? v[0] : s;
        }
    }
}
