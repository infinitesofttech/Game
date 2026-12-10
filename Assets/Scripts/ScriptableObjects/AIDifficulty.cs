using UnityEngine;

namespace PatangKapoChe
{
    [CreateAssetMenu(menuName = "PatangKapoChe/AI Difficulty")]
    public class AIDifficulty : ScriptableObject
    {
        public string displayName = "Easy";
        [Tooltip("Steering smoothing speed (higher = reacts faster).")]
        public float reaction = 2f;
        [Tooltip("Random aim error in metres.")]
        public float aimNoise = 8f;
        [Tooltip("Side-to-side sawing amplitude across the enemy string (m).")]
        public float sawAmplitude = 6f;
        public float sawSpeed = 1.5f;
        [Tooltip("Where on the enemy string to aim: 0 = player's hand, 1 = player's kite.")]
        [Range(0.2f, 0.95f)] public float aimAlongString = 0.6f;
        [Tooltip("Fraction of string health at which the AI retreats.")]
        [Range(0f, 1f)] public float retreatHealth = 0.25f;
        public float minAltitude = 20f;
        [Tooltip("Coin reward tier (the server computes the real amount).")]
        public int rewardTier = 1;
    }
}
