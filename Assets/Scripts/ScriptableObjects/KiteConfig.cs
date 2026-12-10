using UnityEngine;

namespace PatangKapoChe
{
    /// <summary>Per-kite tuning. Create via Assets > Create > PatangKapoChe > Kite Config.</summary>
    [CreateAssetMenu(menuName = "PatangKapoChe/Kite Config")]
    public class KiteConfig : ScriptableObject
    {
        [Header("Identity")]
        public string displayName = "Basic Kite";

        [Header("Body (SI units, kg / m^2)")]
        public float mass = 0.15f;
        public float sailArea = 0.3f;
        public float airDensity = 1.2f;

        [Header("Aerodynamics")]
        [Tooltip("Normal-force coefficient of the sail (flat plate ~1.1).")]
        public float normalCoeff = 1.1f;
        [Tooltip("Parasitic drag coefficient.")]
        public float dragCoeff = 0.25f;
        [Tooltip("Resting angle of attack (deg). Higher = more lift and more drag.")]
        public float angleOfAttackDeg = 30f;
        public float minAngleOfAttackDeg = 8f;
        [Tooltip("Arcade sideways thrust when steering, as a multiple of wind pressure on the sail. Needed so the AI/player can fly across the wind to reach an enemy string.")]
        public float lateralThrust = 1.5f;
        [Tooltip("Camber lift: extra lift perpendicular to the wind (a curved/bowed kite climbs better than a flat plate). Tuned with tools/physics_sim.py.")]
        public float camberLift = 0.5f;

        [Header("Handling")]
        [Tooltip("Max sideways tilt of the sail from steering (deg).")]
        public float maxYawDeg = 45f;
        [Tooltip("Extra/less angle of attack from vertical steering (deg).")]
        public float maxPitchDeg = 22f;
        [Tooltip("How fast the kite follows its target orientation (1/s).")]
        public float turnResponsiveness = 4f;
        [Tooltip("Cosmetic roll when steering (deg).")]
        public float visualBankDeg = 35f;

        [Header("String")]
        public float stringMinLength = 5f;
        public float stringMaxLength = 150f;
        [Tooltip("Reel in/out speed in m/s.")]
        public float reelSpeed = 12f;
        public float stringStiffness = 60f;
        public float stringDamping = 4f;

        [Header("Combat")]
        public float stringHealth = 100f;
        [Tooltip("Multiplier on damage dealt to enemy strings (manja quality).")]
        public float stringSharpness = 1f;
        [Tooltip("Tension (N) above which the string takes self-damage; also the reference for cutting power.")]
        public float breakTension = 40f;
    }
}
