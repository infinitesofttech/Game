using UnityEngine;

namespace PatangKapoChe
{
    /// <summary>
    /// Procedural wind: steady base wind + gusts + slow direction drift + altitude shear + weak thermals.
    /// Everything is deterministic from time/position so it is cheap and easy to sync online later.
    /// </summary>
    public class WindSystem : MonoBehaviour
    {
        public static WindSystem Instance { get; private set; }

        [Header("Base wind")]
        [Tooltip("Compass yaw the wind blows TOWARD (0 = +Z).")]
        public float baseYawDeg = 0f;
        public float baseSpeed = 6f;
        [Tooltip("Direction wander in degrees.")]
        public float directionVariation = 20f;

        [Header("Gusts")]
        public float gustAmplitude = 2.5f;
        public float gustFrequency = 0.25f;
        [Tooltip("Extra speed fraction per metre of altitude (wind is stronger higher up).")]
        public float altitudeShear = 0.004f;

        [Header("Thermals")]
        public float thermalStrength = 0.8f;

        public float CurrentSpeed { get; private set; }
        public float CurrentYawDeg { get; private set; }

        void Awake()
        {
            Instance = this;
        }

        void Update()
        {
            Vector3 w = GetWind(Vector3.up * 30f);
            CurrentSpeed = new Vector2(w.x, w.z).magnitude;
            CurrentYawDeg = Mathf.Atan2(w.x, w.z) * Mathf.Rad2Deg;
        }

        public Vector3 GetWind(Vector3 p)
        {
            float t = Time.time;
            float yaw = baseYawDeg + (Mathf.PerlinNoise(t * 0.05f, 11.3f) - 0.5f) * 2f * directionVariation;
            float gust = (Mathf.PerlinNoise(t * gustFrequency, p.x * 0.01f + p.z * 0.01f) - 0.5f) * 2f * gustAmplitude;
            float speed = Mathf.Max(0f, baseSpeed * (1f + altitudeShear * Mathf.Max(0f, p.y)) + gust);
            Vector3 w = Quaternion.Euler(0f, yaw, 0f) * Vector3.forward * speed;
            w.y = (Mathf.PerlinNoise(t * 0.2f, p.z * 0.01f + 40f) - 0.5f) * 2f * thermalStrength;
            return w;
        }
    }
}
