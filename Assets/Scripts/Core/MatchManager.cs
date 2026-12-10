using System;
using System.Collections.Generic;
using UnityEngine;

namespace PatangKapoChe
{
    [Serializable]
    public class MatchResultData
    {
        public string match_id;
        public string mode;           // "battle"
        public string result;         // "win" | "loss"
        public int duration_seconds;
        public int cuts;
        public int catches;
        public string opponent_id;
        // NOTE: no coin / xp fields. The backend computes rewards; the client is never trusted.
    }

    /// <summary>Single-player battle rules: cut all AI kites to win, lose if your string is cut. Catch loose kites for bonus.</summary>
    public class MatchManager : MonoBehaviour
    {
        public KiteController player;
        public List<KiteController> opponents = new List<KiteController>();
        public float catchRadius = 3f;
        public float looseKiteLifetime = 60f;
        public float groundY = 0f;

        public int Score { get; private set; }
        public int Cuts { get; private set; }
        public int Catches { get; private set; }
        public bool Finished { get; private set; }
        public string Result { get; private set; }
        public float Elapsed { get; private set; }

        public static event Action<MatchResultData> MatchEnded;

        string matchId;
        readonly Dictionary<KiteController, float> looseSince = new Dictionary<KiteController, float>();

        void Start()
        {
            matchId = Guid.NewGuid().ToString("N");
            player.StringCut += OnPlayerCut;
            foreach (var o in opponents) o.StringCut += OnOpponentCut;
        }

        void OnDestroy()
        {
            if (player) player.StringCut -= OnPlayerCut;
            foreach (var o in opponents) if (o) o.StringCut -= OnOpponentCut;
        }

        void Update()
        {
            if (Finished) return;
            Elapsed += Time.deltaTime;

            for (int i = KiteController.LooseKites.Count - 1; i >= 0; i--)
            {
                var k = KiteController.LooseKites[i];
                if (k == null) continue;
                if (!looseSince.ContainsKey(k)) looseSince[k] = Time.time;

                bool caught = k != player && !player.IsLoose &&
                              Vector3.Distance(k.transform.position, player.transform.position) < catchRadius;
                bool expired = k.transform.position.y < groundY || Time.time - looseSince[k] > looseKiteLifetime;

                if (caught) { Catches++; Score += 50; if (AudioManager.Instance) AudioManager.Instance.Play(AudioManager.Instance.caughtKite); }
                if (caught || expired)
                {
                    looseSince.Remove(k);
                    if (k != player) Destroy(k.gameObject);
                }
            }
        }

        void OnOpponentCut(KiteController k)
        {
            if (Finished) return;
            Cuts++; Score += 100;
            foreach (var o in opponents) if (o && !o.IsLoose) return;
            End("win");
        }

        void OnPlayerCut(KiteController k)
        {
            if (!Finished) End("loss");
        }

        void End(string result)
        {
            Finished = true; Result = result;
            var data = new MatchResultData
            {
                match_id = matchId, mode = "battle", result = result,
                duration_seconds = Mathf.RoundToInt(Elapsed), cuts = Cuts, catches = Catches,
                opponent_id = opponents.Count > 0 ? opponents[0].name : ""
            };
            Debug.Log("Match ended: " + JsonUtility.ToJson(data));
            MatchEnded?.Invoke(data); // Later: BackendClient posts this to /api/v1/matches/complete/
        }
    }
}
