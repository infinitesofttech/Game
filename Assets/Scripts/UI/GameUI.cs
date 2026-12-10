using UnityEngine;
using UnityEngine.EventSystems;
using UnityEngine.SceneManagement;
using UnityEngine.UI;

namespace PatangKapoChe
{
    /// <summary>
    /// Builds and drives all screens from code: Home, Shop, Missions (+ daily reward), HUD, Pause, Result.
    /// Supports English / Hindi / Gujarati (see Loc). Time is frozen (timeScale 0) on menus.
    /// Remove DebugHud from the scene when using this.
    /// </summary>
    public class GameUI : MonoBehaviour
    {
        public KiteController player;
        public StringCombat playerCombat, enemyCombat;
        public PlayerInput input;
        public MatchManager match;
        public WindSystem wind;
        public BackendClient api;
        public KiteLoadout loadout;
        [Tooltip("Font with Devanagari + Gujarati glyphs (e.g. Noto Sans Devanagari / Gujarati TTF). Used when language is not English.")]
        public Font indicFont;

        static bool autoStart;

        enum View { Home, Shop, Missions, Hud, Pause, Result }
        View current;

        Canvas canvas;
        GameObject home, shop, missions, hud, pause, result;
        Text coinsText, statusText, hudInfo, resultTitle, resultBody, shopMsg, missionMsg;
        RectTransform shopList, missionList, playerBar, enemyBar;
        RewardDto reward;
        bool resultShown;

        void Start()
        {
            if (api == null) api = FindFirstObjectByType<BackendClient>();
            EnsureEventSystem();
            BuildAll();
            if (api != null)
            {
                api.LoggedIn += OnLoggedIn;
                api.RewardReceived += OnReward;
                if (api.IsOnline) OnLoggedIn();
            }
            if (autoStart) { autoStart = false; StartMatch(); } else Show(View.Home);
        }

        void OnDestroy()
        {
            if (api != null) { api.LoggedIn -= OnLoggedIn; api.RewardReceived -= OnReward; }
            Time.timeScale = 1f;
        }

        static void EnsureEventSystem()
        {
            if (FindFirstObjectByType<EventSystem>() == null)
                new GameObject("EventSystem", typeof(EventSystem), typeof(StandaloneInputModule));
        }

        // Builds (or rebuilds after a language change) every screen.
        void BuildAll()
        {
            if (canvas != null) Destroy(canvas.gameObject);
            UiKit.Override = Loc.Current == Lang.English ? null : indicFont;

            var go = new GameObject("GameUI", typeof(Canvas), typeof(CanvasScaler), typeof(GraphicRaycaster));
            canvas = go.GetComponent<Canvas>();
            canvas.renderMode = RenderMode.ScreenSpaceOverlay;
            var s = go.GetComponent<CanvasScaler>();
            s.uiScaleMode = CanvasScaler.ScaleMode.ScaleWithScreenSize;
            s.referenceResolution = new Vector2(1920, 1080);
            s.matchWidthOrHeight = 0.5f;

            BuildHome(); BuildShop(); BuildMissions(); BuildHud(); BuildPause(); BuildResult();
        }

        GameObject Full(string name, Color c) => UiKit.Box(canvas.transform, name, Vector2.zero, Vector2.one, c).gameObject;

        void Show(View v)
        {
            current = v;
            home.SetActive(v == View.Home); shop.SetActive(v == View.Shop); missions.SetActive(v == View.Missions);
            hud.SetActive(v == View.Hud); pause.SetActive(v == View.Pause); result.SetActive(v == View.Result);
            Time.timeScale = v == View.Hud ? 1f : 0f;
            if (v == View.Home) RefreshProfile();
            if (v == View.Shop) RefreshShop();
            if (v == View.Missions) RefreshMissions();
        }

        void Click(System.Action a) { AudioManager.Instance?.Click(); a(); }

        void OnLoggedIn() { RefreshProfile(); }

        string CoinsLine(PlayerDto p) => $"{Loc.T("level")} {p.level}   {Loc.T("coins")}: {p.coins}";

        // ---------- Home ----------
        void BuildHome()
        {
            home = Full("Home", new Color(0.05f, 0.08f, 0.2f, 0.82f));
            var t = home.transform;
            UiKit.Label(t, Loc.T("title"), 110, new Vector2(0, 0.68f), new Vector2(1, 0.92f), color: UiKit.Saffron);
            UiKit.Label(t, Loc.T("subtitle"), 40, new Vector2(0, 0.6f), new Vector2(1, 0.7f));
            coinsText = UiKit.Label(t, "", 44, new Vector2(0.55f, 0.9f), new Vector2(0.98f, 0.99f), TextAnchor.MiddleRight);
            statusText = UiKit.Label(t, "", 30, new Vector2(0, 0.02f), new Vector2(1, 0.08f), color: new Color(1, 1, 1, 0.7f));
            UiKit.Button(t, Loc.T("play"), new Vector2(0.35f, 0.4f), new Vector2(0.65f, 0.54f), () => Click(StartMatch), size: 56);
            UiKit.Button(t, Loc.T("shop"), new Vector2(0.35f, 0.24f), new Vector2(0.65f, 0.36f), () => Click(() => Show(View.Shop)), UiKit.Panel, 42);
            UiKit.Button(t, Loc.T("missions"), new Vector2(0.35f, 0.1f), new Vector2(0.65f, 0.21f), () => Click(() => Show(View.Missions)), UiKit.Panel, 42);
            UiKit.Button(t, Loc.NativeName(Loc.Current), new Vector2(0.02f, 0.9f), new Vector2(0.18f, 0.98f), () => Click(CycleLanguage), UiKit.Panel, 30);
        }

        void CycleLanguage()
        {
            Loc.Current = (Lang)(((int)Loc.Current + 1) % 3);
            BuildAll();
            Show(View.Home);
        }

        void RefreshProfile()
        {
            if (api == null || !api.IsOnline) { coinsText.text = ""; statusText.text = Loc.T("offline"); return; }
            statusText.text = "";
            api.GetProfile(p => { coinsText.text = CoinsLine(p); loadout?.Apply(p.equipped_kite); },
                           e => statusText.text = Loc.T("error") + e);
        }

        // ---------- Shop ----------
        void BuildShop()
        {
            shop = Full("Shop", new Color(0.05f, 0.08f, 0.2f, 0.95f));
            var t = shop.transform;
            UiKit.Label(t, Loc.T("shop"), 70, new Vector2(0.05f, 0.88f), new Vector2(0.6f, 0.99f), TextAnchor.MiddleLeft, UiKit.Saffron);
            shopMsg = UiKit.Label(t, "", 32, new Vector2(0.05f, 0.02f), new Vector2(0.7f, 0.1f), TextAnchor.MiddleLeft);
            UiKit.Button(t, Loc.T("back"), new Vector2(0.8f, 0.9f), new Vector2(0.97f, 0.98f), () => Click(() => Show(View.Home)), UiKit.Panel, 36);
            shopList = UiKit.Rect(t, "List", new Vector2(0.05f, 0.12f), new Vector2(0.95f, 0.86f));
        }

        void RefreshShop()
        {
            UiKit.Clear(shopList);
            if (api == null || !api.IsOnline) { shopMsg.text = Loc.T("offline"); return; }
            shopMsg.text = Loc.T("loading");
            string err = Loc.T("error");
            api.GetKites(kites => api.GetInventory(inv => api.GetProfile(p => BuildShopRows(kites, inv, p),
                e => shopMsg.text = err + e), e => shopMsg.text = err + e), e => shopMsg.text = err + e);
        }

        void BuildShopRows(KiteDto[] kites, InventoryDto inv, PlayerDto p)
        {
            UiKit.Clear(shopList);
            shopMsg.text = $"{Loc.T("coins")}: {p.coins}";
            coinsText.text = CoinsLine(p);
            loadout?.Apply(inv.equipped);
            float rowH = 1f / Mathf.Max(4, kites.Length);
            for (int i = 0; i < kites.Length; i++)
            {
                var k = kites[i];
                float top = 1f - i * rowH, bot = top - rowH * 0.9f;
                var row = UiKit.Box(shopList, k.code, new Vector2(0, bot), new Vector2(1, top), UiKit.Panel).transform;
                UiKit.Label(row, k.name, 42, new Vector2(0.03f, 0.35f), new Vector2(0.5f, 1f), TextAnchor.MiddleLeft);
                UiKit.Label(row, $"{k.rarity.ToUpper()}  •  {Loc.T("unlock")} {k.unlock_level}", 26, new Vector2(0.03f, 0f), new Vector2(0.5f, 0.45f), TextAnchor.MiddleLeft, new Color(1, 1, 1, 0.65f));

                bool owned = System.Array.IndexOf(inv.kites, k.code) >= 0;
                var min = new Vector2(0.65f, 0.15f); var max = new Vector2(0.97f, 0.85f);
                string code = k.code;
                if (owned && inv.equipped == k.code)
                    UiKit.Button(row, Loc.T("equipped"), min, max, null, new Color(0.3f, 0.7f, 0.4f), 32);
                else if (owned)
                    UiKit.Button(row, Loc.T("equip"), min, max, () => Click(() => api.Equip(code, RefreshShop, e => shopMsg.text = Loc.T("error") + e)), null, 32);
                else if (p.level < k.unlock_level)
                    UiKit.Button(row, Loc.T("locked"), min, max, null, new Color(0.4f, 0.4f, 0.4f), 32);
                else
                    UiKit.Button(row, $"{Loc.T("buy")} {k.price}", min, max,
                        () => Click(() => api.Purchase(code, RefreshShop, e => shopMsg.text = e == "insufficient_coins" ? Loc.T("no_coins") : Loc.T("error") + e)), null, 32);
            }
        }

        // ---------- Missions + daily reward ----------
        void BuildMissions()
        {
            missions = Full("Missions", new Color(0.05f, 0.08f, 0.2f, 0.95f));
            var t = missions.transform;
            UiKit.Label(t, Loc.T("missions"), 70, new Vector2(0.05f, 0.88f), new Vector2(0.6f, 0.99f), TextAnchor.MiddleLeft, UiKit.Saffron);
            missionMsg = UiKit.Label(t, "", 32, new Vector2(0.05f, 0.02f), new Vector2(0.9f, 0.1f), TextAnchor.MiddleLeft);
            UiKit.Button(t, Loc.T("back"), new Vector2(0.8f, 0.9f), new Vector2(0.97f, 0.98f), () => Click(() => Show(View.Home)), UiKit.Panel, 36);
            missionList = UiKit.Rect(t, "List", new Vector2(0.05f, 0.12f), new Vector2(0.95f, 0.86f));
        }

        void RefreshMissions()
        {
            UiKit.Clear(missionList);
            if (api == null || !api.IsOnline) { missionMsg.text = Loc.T("offline"); return; }
            missionMsg.text = Loc.T("loading");
            string err = Loc.T("error");
            api.GetDaily(d => api.GetMissions(ms => BuildMissionRows(d, ms), e => missionMsg.text = err + e), e => missionMsg.text = err + e);
        }

        void BuildMissionRows(DailyStatusDto daily, MissionDto[] ms)
        {
            UiKit.Clear(missionList);
            missionMsg.text = "";
            int rows = ms.Length + 1;
            float rowH = 1f / Mathf.Max(5, rows);

            // Row 0: daily reward
            var r0 = UiKit.Box(missionList, "Daily", new Vector2(0, 1f - rowH * 0.9f), Vector2.one, new Color(0.35f, 0.25f, 0.1f, 0.95f)).transform;
            UiKit.Label(r0, $"{Loc.T("daily")}  ({Loc.T("streak")}: {daily.streak})", 38, new Vector2(0.03f, 0), new Vector2(0.62f, 1), TextAnchor.MiddleLeft);
            if (daily.claimed_today) UiKit.Button(r0, Loc.T("claimed"), new Vector2(0.65f, 0.15f), new Vector2(0.97f, 0.85f), null, new Color(0.4f, 0.4f, 0.4f), 32);
            else UiKit.Button(r0, $"{Loc.T("claim")} +{daily.next_reward}", new Vector2(0.65f, 0.15f), new Vector2(0.97f, 0.85f),
                () => Click(() => api.ClaimDaily(() => { RefreshMissions(); RefreshProfile(); }, e => missionMsg.text = Loc.T("error") + e)), null, 32);

            for (int i = 0; i < ms.Length; i++)
            {
                var m = ms[i];
                float top = 1f - (i + 1) * rowH, bot = top - rowH * 0.9f;
                var row = UiKit.Box(missionList, m.mission, new Vector2(0, bot), new Vector2(1, top), UiKit.Panel).transform;
                UiKit.Label(row, Loc.T("m_" + m.mission), 38, new Vector2(0.03f, 0.35f), new Vector2(0.6f, 1), TextAnchor.MiddleLeft);
                UiKit.Label(row, $"{m.progress}/{m.target}   +{m.reward_coins}", 26, new Vector2(0.03f, 0), new Vector2(0.6f, 0.45f), TextAnchor.MiddleLeft, new Color(1, 1, 1, 0.7f));
                var min = new Vector2(0.65f, 0.15f); var max = new Vector2(0.97f, 0.85f);
                string code = m.mission;
                if (m.claimed) UiKit.Button(row, Loc.T("claimed"), min, max, null, new Color(0.4f, 0.4f, 0.4f), 32);
                else if (m.claimable) UiKit.Button(row, Loc.T("claim"), min, max,
                    () => Click(() => api.ClaimMission(code, () => { RefreshMissions(); RefreshProfile(); }, e => missionMsg.text = Loc.T("error") + e)), null, 32);
                else UiKit.Button(row, "…", min, max, null, new Color(0.25f, 0.28f, 0.4f), 32);
            }
        }

        // ---------- HUD ----------
        void BuildHud()
        {
            hud = UiKit.Rect(canvas.transform, "Hud", Vector2.zero, Vector2.one).gameObject;
            var t = hud.transform;
            hudInfo = UiKit.Label(t, "", 30, new Vector2(0.01f, 0.84f), new Vector2(0.45f, 0.99f), TextAnchor.UpperLeft);
            UiKit.Label(t, Loc.T("you"), 24, new Vector2(0.58f, 0.955f), new Vector2(0.67f, 0.99f), TextAnchor.MiddleRight);
            playerBar = UiKit.Bar(t, new Vector2(0.68f, 0.96f), new Vector2(0.88f, 0.985f), new Color(0.3f, 0.85f, 0.4f));
            UiKit.Label(t, Loc.T("foe"), 24, new Vector2(0.58f, 0.915f), new Vector2(0.67f, 0.95f), TextAnchor.MiddleRight);
            enemyBar = UiKit.Bar(t, new Vector2(0.68f, 0.92f), new Vector2(0.88f, 0.945f), new Color(0.9f, 0.3f, 0.3f));
            UiKit.Button(t, "II", new Vector2(0.92f, 0.9f), new Vector2(0.99f, 0.99f), () => Click(() => Show(View.Pause)), UiKit.Panel, 40);
            UiKit.HoldButton(t, Loc.T("reel"), new Vector2(0.02f, 0.04f), new Vector2(0.16f, 0.16f), h => input.ReelHeld = h);
            UiKit.HoldButton(t, Loc.T("release"), new Vector2(0.18f, 0.04f), new Vector2(0.32f, 0.16f), h => input.ReleaseHeld = h);
            UiKit.Button(t, Loc.T("find"), new Vector2(0.84f, 0.04f), new Vector2(0.98f, 0.16f),
                () => FindFirstObjectByType<FirstPersonCamera>()?.LookAtKite(), UiKit.Panel, 28);
        }

        void StartMatch()
        {
            resultShown = false; reward = null;
            if (api != null) api.StartMatch(1, 1);
            Show(View.Hud);
        }

        void Update()
        {
            if (current == View.Hud && player != null)
            {
                hudInfo.text = $"{Loc.T("wind")} {wind.CurrentSpeed:0.0} m/s   {Loc.T("alt")} {player.Altitude:0} m\n" +
                               $"{Loc.T("str")} {player.StringLength:0} m   {Loc.T("tension")} {player.Tension:0} N\n" +
                               $"{Loc.T("score")} {match.Score}   {Loc.T("cuts")} {match.Cuts}   {Loc.T("catches")} {match.Catches}";
                if (playerCombat) playerBar.anchorMax = new Vector2(playerCombat.Health01, 1);
                if (enemyCombat) enemyBar.anchorMax = new Vector2(enemyCombat.Health01, 1);
                if (match.Finished && !resultShown) ShowResult();
            }
            if (current == View.Result && reward != null) FillReward();
        }

        // ---------- Pause ----------
        void BuildPause()
        {
            pause = Full("Pause", new Color(0, 0, 0, 0.7f));
            var t = pause.transform;
            UiKit.Label(t, Loc.T("paused"), 90, new Vector2(0, 0.65f), new Vector2(1, 0.85f));
            UiKit.Button(t, Loc.T("resume"), new Vector2(0.35f, 0.45f), new Vector2(0.65f, 0.58f), () => Click(() => Show(View.Hud)), size: 48);
            UiKit.Button(t, Loc.T("quit"), new Vector2(0.35f, 0.28f), new Vector2(0.65f, 0.4f), () => Click(Reload), UiKit.Panel, 40);
        }

        // ---------- Result ----------
        void BuildResult()
        {
            result = Full("Result", new Color(0.03f, 0.05f, 0.14f, 0.9f));
            var t = result.transform;
            resultTitle = UiKit.Label(t, "", 110, new Vector2(0, 0.7f), new Vector2(1, 0.92f), color: UiKit.Saffron);
            resultBody = UiKit.Label(t, "", 44, new Vector2(0.2f, 0.38f), new Vector2(0.8f, 0.68f));
            UiKit.Button(t, Loc.T("rematch"), new Vector2(0.2f, 0.15f), new Vector2(0.48f, 0.28f), () => Click(() => { autoStart = true; Reload(); }), size: 48);
            UiKit.Button(t, Loc.T("home"), new Vector2(0.52f, 0.15f), new Vector2(0.8f, 0.28f), () => Click(Reload), UiKit.Panel, 48);
        }

        void ShowResult()
        {
            resultShown = true;
            Show(View.Result);
            resultTitle.text = match.Result == "win" ? Loc.T("win") : Loc.T("lose");
            FillReward();
        }

        void OnReward(RewardDto r) { reward = r; }

        void FillReward()
        {
            string body = $"{Loc.T("score")} {match.Score}   {Loc.T("cuts")} {match.Cuts}   {Loc.T("catches")} {match.Catches}   {Loc.T("time")} {match.Elapsed:0}s\n";
            if (reward != null) body += $"\n+{reward.reward_coins} {Loc.T("coins")}   +{reward.reward_xp} XP   ({Loc.T("level")} {reward.level})";
            else if (api != null && api.IsOnline) body += "\n" + Loc.T("calc");
            else body += "\n" + Loc.T("no_reward");
            resultBody.text = body;
        }

        void Reload()
        {
            Time.timeScale = 1f;
            SceneManager.LoadScene(SceneManager.GetActiveScene().buildIndex);
        }
    }
}
