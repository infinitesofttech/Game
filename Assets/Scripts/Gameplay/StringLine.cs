using UnityEngine;

namespace PatangKapoChe
{
    /// <summary>Draws the kite string with a LineRenderer. Slack strings sag; cut strings trail behind the kite.</summary>
    [RequireComponent(typeof(LineRenderer))]
    public class StringLine : MonoBehaviour
    {
        public KiteController kite;
        public int segments = 24;
        public float maxSag = 8f;

        LineRenderer lr;
        Vector3 trailEnd;

        void Awake()
        {
            lr = GetComponent<LineRenderer>();
            lr.positionCount = segments + 1;
            lr.useWorldSpace = true;
            if (lr.widthMultiplier <= 0f || Mathf.Approximately(lr.widthMultiplier, 1f)) lr.widthMultiplier = 0.03f;
        }

        void LateUpdate()
        {
            if (kite == null) return;
            Vector3 end = kite.transform.position;
            Vector3 start;
            float sag;

            if (kite.IsLoose || kite.anchor == null)
            {
                // Dangling string: the free end lags below/behind the kite.
                Vector3 target = end + Vector3.down * 12f - kite.Velocity * 0.5f;
                trailEnd = trailEnd == Vector3.zero ? target : Vector3.Lerp(trailEnd, target, 1f - Mathf.Exp(-3f * Time.deltaTime));
                start = trailEnd;
                sag = 2f;
            }
            else
            {
                start = kite.anchor.position;
                float slack = Mathf.Max(0f, kite.StringLength - Vector3.Distance(start, end));
                sag = Mathf.Min(maxSag, slack * 0.5f);
            }

            for (int i = 0; i <= segments; i++)
            {
                float u = i / (float)segments;
                Vector3 p = Vector3.Lerp(start, end, u);
                p += Vector3.down * (sag * 4f * u * (1f - u));
                lr.SetPosition(i, p);
            }
        }
    }
}
