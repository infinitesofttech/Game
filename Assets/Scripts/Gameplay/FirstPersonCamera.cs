using UnityEngine;

namespace PatangKapoChe
{
    /// <summary>
    /// First-person 360-degree look from the player's rooftop position. Drag-to-look, optional gyro,
    /// and a "find my kite" helper. Put this on the Camera; set eye to the player's eye transform.
    /// </summary>
    public class FirstPersonCamera : MonoBehaviour
    {
        public Transform eye;
        public KiteController playerKite;
        public bool useGyro;
        public float minPitch = -60f, maxPitch = 89f;

        float yaw, pitch;
        Quaternion gyroBase = Quaternion.identity;
        bool gyroReady;

        void Start()
        {
            // Start by looking at the kite.
            LookAtKite(true);
            if (useGyro) EnableGyro();
        }

        public void EnableGyro()
        {
            useGyro = SystemInfo.supportsGyroscope;
            if (!useGyro) return;
            Input.gyro.enabled = true;
            gyroReady = true;
            gyroBase = Quaternion.Euler(0f, yaw, 0f);
        }

        public void AddLook(Vector2 delta, bool invertY)
        {
            yaw += delta.x;
            pitch += (invertY ? delta.y : -delta.y);
            pitch = Mathf.Clamp(pitch, minPitch, maxPitch);
        }

        public void LookAtKite(bool instant = false)
        {
            if (!playerKite || !eye) return;
            Vector3 d = playerKite.transform.position - eye.position;
            yaw = Mathf.Atan2(d.x, d.z) * Mathf.Rad2Deg;
            pitch = -Mathf.Atan2(d.y, new Vector2(d.x, d.z).magnitude) * Mathf.Rad2Deg;
            pitch = Mathf.Clamp(pitch, minPitch, maxPitch);
        }

        void LateUpdate()
        {
            if (eye) transform.position = eye.position;

            Quaternion manual = Quaternion.Euler(pitch, yaw, 0f);
            if (useGyro && gyroReady)
            {
                Quaternion a = Input.gyro.attitude;
                Quaternion g = Quaternion.Euler(90f, 0f, 0f) * new Quaternion(a.x, a.y, -a.z, -a.w);
                transform.rotation = gyroBase * g * Quaternion.Euler(pitch, 0f, 0f);
            }
            else transform.rotation = manual;
        }
    }
}
