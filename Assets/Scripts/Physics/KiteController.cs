using System;
using System.Collections.Generic;
using UnityEngine;

namespace PatangKapoChe
{
    /// <summary>
    /// Simplified kite flight model.
    /// Model axes: transform.forward = sail normal (faces the incoming air), transform.up = spine towards the top.
    ///
    /// Forces: flat-plate normal force + parasitic drag from relative wind, gravity, and a spring/damper tether
    /// to the player's hand (anchor). Orientation is NOT simulated by torques: it is driven to a target
    /// (wind-facing + angle of attack + steering) with smoothing, which is stable and easy to tune.
    /// Steering tilts the sail, which deflects the force and makes the kite dart left/right/up/down.
    /// </summary>
    [RequireComponent(typeof(Rigidbody))]
    public class KiteController : MonoBehaviour
    {
        public static readonly List<KiteController> LooseKites = new List<KiteController>();

        public KiteConfig config;
        [Tooltip("The hand / spool position the string is attached to.")]
        public Transform anchor;
        public WindSystem wind;

        /// <summary>x: left/right (-1..1), y: down/up (-1..1).</summary>
        public Vector2 SteerInput { get; set; }
        /// <summary>+1 reel in, -1 release string, 0 hold.</summary>
        public float ReelInput { get; set; }

        public float StringLength { get; private set; }
        public float Tension { get; private set; }
        public bool IsLoose { get; private set; }
        public Vector3 Velocity => rb.linearVelocity;
        /// <summary>Right-hand lateral axis as seen by a pilot looking downwind.</summary>
        public Vector3 Right { get; private set; } = Vector3.right;
        public float Altitude => transform.position.y;

        public event Action<KiteController> StringCut;

        Rigidbody rb;
        Vector2 steerSmoothed;

        void Awake()
        {
            rb = GetComponent<Rigidbody>();
            rb.mass = config.mass;
            rb.useGravity = true;
            rb.maxLinearVelocity = 30f;
            rb.linearDamping = 0.05f;
            rb.constraints = RigidbodyConstraints.FreezeRotation;
            rb.interpolation = RigidbodyInterpolation.Interpolate;
            rb.collisionDetectionMode = CollisionDetectionMode.ContinuousDynamic;
            if (wind == null) wind = WindSystem.Instance != null ? WindSystem.Instance : FindFirstObjectByType<WindSystem>();
        }

        void Start()
        {
            float d = anchor ? Vector3.Distance(anchor.position, transform.position) : config.stringMinLength;
            StringLength = Mathf.Clamp(d + 5f, config.stringMinLength, config.stringMaxLength);
        }

        /// <summary>Swap kite stats at runtime (e.g. after equipping a different kite in the shop).</summary>
        public void SetConfig(KiteConfig c)
        {
            if (c == null) return;
            config = c;
            if (rb == null) rb = GetComponent<Rigidbody>();
            rb.mass = c.mass;
            GetComponent<StringCombat>()?.ResetHealth();
        }

        void FixedUpdate()
        {
            float dt = Time.fixedDeltaTime;

            // Smooth input so touch jitter doesn't twitch the kite.
            steerSmoothed = Vector2.Lerp(steerSmoothed, Vector2.ClampMagnitude(SteerInput, 1f), 1f - Mathf.Exp(-8f * dt));

            Vector3 airVel = wind ? wind.GetWind(rb.position) : Vector3.zero;
            Vector3 rel = airVel - rb.linearVelocity; // air velocity as seen by the kite
            float speed = rel.magnitude;

            if (speed > 0.2f)
            {
                UpdateOrientation(rel / speed, dt);
                ApplyAero(rel, speed, airVel.magnitude);
            }

            if (!IsLoose && anchor) ApplyTether(dt);
            else Tension = 0f;
        }

        void UpdateOrientation(Vector3 windDir, float dt)
        {
            Vector3 flat = new Vector3(windDir.x, 0f, windDir.z);
            if (flat.sqrMagnitude < 1e-4f) flat = transform.forward;
            flat.Normalize();
            Right = Vector3.Cross(Vector3.up, flat);

            // Sail faces the incoming air, pitched down so the push has an upward component.
            Vector3 n0 = -windDir;
            Vector3 axis = Vector3.Cross(Vector3.up, n0);
            if (axis.sqrMagnitude < 1e-4f) axis = Right;
            axis.Normalize();

            float aoa = Mathf.Max(config.minAngleOfAttackDeg, config.angleOfAttackDeg + steerSmoothed.y * config.maxPitchDeg);
            Vector3 n = Quaternion.AngleAxis(aoa, axis) * n0;
            n = Quaternion.AngleAxis(steerSmoothed.x * config.maxYawDeg, Vector3.up) * n;

            Vector3 up = Vector3.ProjectOnPlane(Vector3.up, n);
            if (up.sqrMagnitude < 1e-4f) up = transform.up;
            up = Quaternion.AngleAxis(-steerSmoothed.x * config.visualBankDeg, n) * up.normalized;

            Quaternion target = Quaternion.LookRotation(n.normalized, up);
            rb.MoveRotation(Quaternion.Slerp(rb.rotation, target, 1f - Mathf.Exp(-config.turnResponsiveness * dt)));
        }

        void ApplyAero(Vector3 rel, float speed, float windSpeed)
        {
            float qa = 0.5f * config.airDensity * config.sailArea;
            Vector3 n = transform.forward;
            Vector3 normalForce = n * (Vector3.Dot(rel, n) * speed * qa * config.normalCoeff);
            Vector3 drag = rel * (speed * qa * config.dragCoeff);

            // Camber lift: perpendicular to the flow, towards 'up', strongest around 45 deg angle of attack.
            Vector3 flow = rel / speed;
            Vector3 liftDir = Vector3.up - Vector3.Dot(Vector3.up, flow) * flow;
            Vector3 lift = Vector3.zero;
            if (liftDir.sqrMagnitude > 1e-6f)
            {
                float ca = Mathf.Abs(Vector3.Dot(flow, n));
                float sa = Mathf.Sqrt(Mathf.Max(0f, 1f - ca * ca));
                lift = liftDir.normalized * (qa * config.camberLift * speed * speed * 2f * ca * sa);
            }

            // Sideways dart when steering (arcade: a flick of the string makes the kite shoot across).
            Vector3 dart = Right * (steerSmoothed.x * config.lateralThrust * qa * windSpeed * windSpeed);
            rb.AddForce(normalForce + drag + lift + dart);
        }

        void ApplyTether(float dt)
        {
            // Reel / release
            StringLength = Mathf.Clamp(StringLength - ReelInput * config.reelSpeed * dt,
                                       config.stringMinLength, config.stringMaxLength);

            Vector3 toKite = rb.position - anchor.position;
            float d = toKite.magnitude;
            if (d < 1e-3f) { Tension = 0f; return; }
            Vector3 dir = toKite / d;

            Tension = 0f;
            if (d > StringLength)
            {
                float stretch = d - StringLength;
                float radialV = Vector3.Dot(rb.linearVelocity, dir);
                float t = config.stringStiffness * stretch + config.stringDamping * Mathf.Max(0f, radialV);
                Tension = Mathf.Max(0f, t);
                rb.AddForce(-dir * Tension);
            }
        }

        /// <summary>Called when this kite's string is cut. The kite drifts free and can be caught.</summary>
        public void CutString()
        {
            if (IsLoose) return;
            IsLoose = true;
            Tension = 0f;
            LooseKites.Add(this);
            StringCut?.Invoke(this);
        }

        void OnDestroy()
        {
            LooseKites.Remove(this);
        }
    }
}
