using UnityEngine;

namespace PatangKapoChe
{
    /// <summary>
    /// AI pilot. Drives a KiteController through the same SteerInput/ReelInput API as the player.
    /// Strategy: climb to a safe altitude, then drag its string across the target's string while sawing
    /// side to side. Retreats (reels in and climbs) when its own string is badly damaged.
    /// </summary>
    [RequireComponent(typeof(KiteController), typeof(StringCombat))]
    public class KiteAI : MonoBehaviour
    {
        public AIDifficulty difficulty;
        public KiteController target;

        KiteController me;
        StringCombat combat;
        Vector2 steer;
        Vector3 noise;
        float noiseTimer;

        void Awake()
        {
            me = GetComponent<KiteController>();
            combat = GetComponent<StringCombat>();
        }

        void Update()
        {
            if (me.IsLoose || target == null || target.IsLoose) { me.SteerInput = Vector2.zero; me.ReelInput = 0f; return; }

            noiseTimer -= Time.deltaTime;
            if (noiseTimer <= 0f)
            {
                noise = Random.insideUnitSphere * difficulty.aimNoise;
                noiseTimer = Random.Range(1f, 2.5f);
            }

            bool retreat = combat.Health01 < difficulty.retreatHealth;
            Vector3 aim;
            if (retreat)
            {
                aim = me.anchor.position + (transform.position - me.anchor.position).normalized * 40f + Vector3.up * 60f;
            }
            else
            {
                Vector3 onString = Vector3.Lerp(target.anchor.position, target.transform.position, difficulty.aimAlongString);
                float saw = Mathf.Sin(Time.time * difficulty.sawSpeed) * difficulty.sawAmplitude;
                // Aim slightly PAST the enemy string so our string actually crosses it (we can't fly upwind).
                Vector3 side = target.anchor.position - me.anchor.position; side.y = 0f;
                side = side.sqrMagnitude > 1e-3f ? side.normalized : me.Right;
                aim = onString + side * 15f + me.Right * saw + noise;
            }
            if (aim.y < difficulty.minAltitude) aim.y = difficulty.minAltitude;

            Vector3 to = aim - transform.position;
            float dist = Mathf.Max(to.magnitude, 0.01f);
            Vector2 desired = new Vector2(
                Mathf.Clamp(Vector3.Dot(to, me.Right) / Mathf.Min(dist, 25f), -1f, 1f),
                Mathf.Clamp(to.y / Mathf.Min(dist, 25f), -1f, 1f));

            steer = Vector2.Lerp(steer, desired, 1f - Mathf.Exp(-difficulty.reaction * Time.deltaTime));
            me.SteerInput = steer;

            // Keep the string taut but let it out when climbing; reel in when retreating.
            // String just long enough to reach the aim point; never pay out more, or the kite drifts off downwind.
            float want = Vector3.Distance(me.anchor.position, aim) + 4f;
            if (retreat) me.ReelInput = 0.5f;
            else if (me.StringLength < want) me.ReelInput = -1f;
            else if (me.StringLength > want + 8f) me.ReelInput = 0.5f;
            else me.ReelInput = 0f;
        }
    }
}
