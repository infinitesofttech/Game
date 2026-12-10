using System;
using System.Collections;
using System.Text;
using UnityEngine;
using UnityEngine.Networking;

namespace PatangKapoChe
{
    /// <summary>
    /// REST client for the Django API (backend/). All callbacks run on the main thread.
    /// The client only reports what happened; the server computes coins/XP and returns them.
    /// Set baseUrl to your HTTPS host, e.g. https://yourname.pythonanywhere.com/api/v1/
    /// </summary>
    public class BackendClient : MonoBehaviour
    {
        public static BackendClient Instance { get; private set; }

        public string baseUrl = "http://10.0.2.2:8000/api/v1/"; // Android emulator -> host machine
        public bool IsOnline { get; private set; }
        public string MatchId { get; private set; }
        public event Action LoggedIn;
        public event Action<RewardDto> RewardReceived;

        string access, refresh;

        [Serializable] class Tokens { public string access; public string refresh; }
        [Serializable] class StartBody { public int opponents = 1; public int tier = 1; }
        [Serializable] class StartResp { public string match_id; }
        [Serializable] class KiteBody { public string kite; }

        void Awake() { Instance = this; }
        void OnEnable() { MatchManager.MatchEnded += OnMatchEnded; }
        void OnDisable() { MatchManager.MatchEnded -= OnMatchEnded; }

        IEnumerator Start()
        {
            access = PlayerPrefs.GetString("access", "");
            refresh = PlayerPrefs.GetString("refresh", "");
            bool ok = false;
            if (!string.IsNullOrEmpty(refresh))
                yield return Send("auth/refresh/", "POST", JsonUtility.ToJson(new Tokens { refresh = refresh }), false, j => { SaveTokens(j); ok = true; });
            if (!ok)
                yield return Send("auth/guest/", "POST", "{}", false, j => { SaveTokens(j); ok = true; });
            IsOnline = ok;
            if (ok) LoggedIn?.Invoke();
        }

        void SaveTokens(string json)
        {
            var t = JsonUtility.FromJson<Tokens>(json);
            if (!string.IsNullOrEmpty(t.access)) access = t.access;
            if (!string.IsNullOrEmpty(t.refresh)) refresh = t.refresh;
            PlayerPrefs.SetString("access", access);
            PlayerPrefs.SetString("refresh", refresh);
        }

        // ---- API calls used by the UI ----
        public void GetProfile(Action<PlayerDto> ok, Action<string> fail = null) =>
            StartCoroutine(Send("player/me/", "GET", null, true, j => ok(JsonUtility.FromJson<PlayerDto>(j)), fail));

        public void GetKites(Action<KiteDto[]> ok, Action<string> fail = null) =>
            StartCoroutine(Send("kites/", "GET", null, true, j => ok(JsonUtility.FromJson<KiteListDto>("{\"items\":" + j + "}").items), fail));

        public void GetInventory(Action<InventoryDto> ok, Action<string> fail = null) =>
            StartCoroutine(Send("inventory/", "GET", null, true, j => ok(JsonUtility.FromJson<InventoryDto>(j)), fail));

        public void Purchase(string kite, Action ok, Action<string> fail = null) =>
            StartCoroutine(Send("shop/purchase/", "POST", JsonUtility.ToJson(new KiteBody { kite = kite }), true, _ => ok(), fail));

        public void Equip(string kite, Action ok, Action<string> fail = null) =>
            StartCoroutine(Send("inventory/equip/", "POST", JsonUtility.ToJson(new KiteBody { kite = kite }), true, _ => ok(), fail));

        public void GetMissions(Action<MissionDto[]> ok, Action<string> fail = null) =>
            StartCoroutine(Send("missions/", "GET", null, true, j => ok(JsonUtility.FromJson<MissionListDto>("{\"items\":" + j + "}").items), fail));

        public void ClaimMission(string mission, Action ok, Action<string> fail = null) =>
            StartCoroutine(Send("missions/claim/", "POST", "{\"mission\":\"" + mission + "\"}", true, _ => ok(), fail));

        public void GetDaily(Action<DailyStatusDto> ok, Action<string> fail = null) =>
            StartCoroutine(Send("rewards/daily/", "GET", null, true, j => ok(JsonUtility.FromJson<DailyStatusDto>(j)), fail));

        public void ClaimDaily(Action ok, Action<string> fail = null) =>
            StartCoroutine(Send("rewards/daily/", "POST", "{}", true, _ => ok(), fail));

        public void StartMatch(int opponents, int tier)
        {
            MatchId = null;
            if (!IsOnline) return;
            StartCoroutine(Send("matches/start/", "POST", JsonUtility.ToJson(new StartBody { opponents = opponents, tier = tier }), true,
                j => MatchId = JsonUtility.FromJson<StartResp>(j).match_id));
        }

        void OnMatchEnded(MatchResultData d)
        {
            if (string.IsNullOrEmpty(MatchId)) return; // offline: no server reward
            d.match_id = MatchId;
            StartCoroutine(Send("matches/complete/", "POST", JsonUtility.ToJson(d), true,
                j => RewardReceived?.Invoke(JsonUtility.FromJson<RewardDto>(j))));
        }

        IEnumerator Send(string path, string method, string body, bool auth, Action<string> ok, Action<string> fail = null)
        {
            using (var req = new UnityWebRequest(baseUrl + path, method))
            {
                if (body != null) req.uploadHandler = new UploadHandlerRaw(Encoding.UTF8.GetBytes(body));
                req.downloadHandler = new DownloadHandlerBuffer();
                req.SetRequestHeader("Content-Type", "application/json");
                if (auth) req.SetRequestHeader("Authorization", "Bearer " + access);
                req.timeout = 10;
                yield return req.SendWebRequest();
                if (req.result == UnityWebRequest.Result.Success) ok?.Invoke(req.downloadHandler.text);
                else
                {
                    string code = "network";
                    if (req.responseCode > 0)
                    {
                        code = "http_" + req.responseCode;
                        try
                        {
                            var e = JsonUtility.FromJson<ErrorDto>(req.downloadHandler.text);
                            if (e != null && !string.IsNullOrEmpty(e.error)) code = e.error;
                        }
                        catch (ArgumentException) { /* non-JSON body */ }
                    }
                    Debug.LogWarning($"API {path} failed: {code}");
                    fail?.Invoke(code);
                }
            }
        }
    }
}
