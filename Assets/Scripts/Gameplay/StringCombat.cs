using System.Collections.Generic;
using UnityEngine;

namespace PatangKapoChe
{
    /// <summary>
    /// String health + kite-cutting. Strings are modelled as straight segments anchor -> kite.
    /// When two segments come within contactRadius they saw each other. Damage dealt scales with the
    /// attacker's string sharpness, its tension (a taut string cuts better) and the relative sliding speed.
    /// </summary>
    [RequireComponent(typeof(KiteController))]
    public class StringCombat : MonoBehaviour
    {
        static readonly List<StringCombat> All = new List<StringCombat>();

        public float contactRadius = 1.5f;
        public float damageScale = 12f;
        [Tooltip("Damage per second per (tension over break tension) when over-pulling.")]
        public float overPullDamage = 8f;

        public float Health { get; private set; }
        public float MaxHealth { get; private set; }
        public float Health01 => MaxHealth > 0 ? Mathf.Clamp01(Health / MaxHealth) : 0f;
        public bool InContact { get; private set; }

        KiteController kite;

        void Awake() { kite = GetComponent<KiteController>(); }

        void OnEnable()
        {
            All.Add(this);
            MaxHealth = Health = kite.config.stringHealth;
        }

        void OnDisable() { All.Remove(this); }

        public void ResetHealth()
        {
            MaxHealth = Health = kite.config.stringHealth;
        }

        Vector3 Start_ => kite.anchor.position;
        Vector3 End_ => kite.transform.position;

        void FixedUpdate()
        {
            if (kite.IsLoose) return;
            float dt = Time.fixedDeltaTime;
            InContact = false;

            // Only a human can over-pull; AI pilots manage their own string.
            if (kite.Tension > kite.config.breakTension && GetComponent<KiteAI>() == null)
                ApplyDamage(overPullDamage * (kite.Tension / kite.config.breakTension - 1f) * dt);

            for (int i = 0; i < All.Count; i++)
            {
                StringCombat other = All[i];
                if (other == this || other.kite.IsLoose || other.kite.anchor == kite.anchor) continue;
                // Resolve each pair once, from the side with the lower instance id.
                if (GetInstanceID() > other.GetInstanceID()) continue;
                Resolve(this, other, dt);
            }
        }

        static void Resolve(StringCombat a, StringCombat b, float dt)
        {
            ClosestSegments(a.Start_, a.End_, b.Start_, b.End_, out float s, out float t, out float dist);
            float radius = Mathf.Max(a.contactRadius, b.contactRadius);
            if (dist > radius) return;

            a.InContact = b.InContact = true;
            // Contact point velocity: anchor is fixed, kite end moves; linear in between.
            Vector3 va = a.kite.Velocity * s;
            Vector3 vb = b.kite.Velocity * t;
            float slide = (va - vb).magnitude;

            float powerA = a.kite.config.stringSharpness * (0.3f + a.kite.Tension / a.kite.config.breakTension);
            float powerB = b.kite.config.stringSharpness * (0.3f + b.kite.Tension / b.kite.config.breakTension);

            float baseDmg = (0.5f + slide) * a.damageScale * dt;
            b.ApplyDamage(powerA * baseDmg);
            a.ApplyDamage(powerB * baseDmg);
        }

        public void ApplyDamage(float amount)
        {
            if (kite.IsLoose || amount <= 0f) return;
            Health -= amount;
            if (Health <= 0f)
            {
                Health = 0f;
                kite.CutString();
            }
        }

        /// <summary>Closest points between segments p1-q1 and p2-q2 (Ericson, Real-Time Collision Detection).</summary>
        public static void ClosestSegments(Vector3 p1, Vector3 q1, Vector3 p2, Vector3 q2,
                                           out float s, out float t, out float distance)
        {
            Vector3 d1 = q1 - p1, d2 = q2 - p2, r = p1 - p2;
            float a = Vector3.Dot(d1, d1), e = Vector3.Dot(d2, d2), f = Vector3.Dot(d2, r);
            const float eps = 1e-6f;

            if (a <= eps && e <= eps) { s = t = 0f; }
            else if (a <= eps) { s = 0f; t = Mathf.Clamp01(f / e); }
            else
            {
                float c = Vector3.Dot(d1, r);
                if (e <= eps) { t = 0f; s = Mathf.Clamp01(-c / a); }
                else
                {
                    float b = Vector3.Dot(d1, d2);
                    float denom = a * e - b * b;
                    s = denom > eps ? Mathf.Clamp01((b * f - c * e) / denom) : 0f;
                    t = (b * s + f) / e;
                    if (t < 0f) { t = 0f; s = Mathf.Clamp01(-c / a); }
                    else if (t > 1f) { t = 1f; s = Mathf.Clamp01((b - c) / a); }
                }
            }
            distance = Vector3.Distance(p1 + d1 * s, p2 + d2 * t);
        }
    }
}
