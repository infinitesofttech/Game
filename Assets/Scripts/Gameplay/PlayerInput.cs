using UnityEngine;

namespace PatangKapoChe
{
    /// <summary>
    /// Touch + editor input.
    ///  - Left 40% of screen: drag to look around (360 degrees).
    ///  - Right 60%: press and drag = virtual stick; stick offset steers the kite (x: left/right, y: altitude).
    ///  - Reel / Release: hold UI buttons (set ReelHeld / ReleaseHeld) or keys R / F in editor.
    /// Editor: left mouse = steer stick, right mouse = look.
    /// Requires Project Settings > Player > Active Input Handling = "Both" or "Input Manager (Old)".
    /// </summary>
    public class PlayerInput : MonoBehaviour
    {
        public KiteController kite;
        public FirstPersonCamera cam;

        [Header("Settings (persist via PlayerPrefs)")]
        [Range(0.3f, 3f)] public float steerSensitivity = 1f;
        [Range(0.3f, 3f)] public float lookSensitivity = 1f;
        public bool invertY;
        [Tooltip("Physical stick radius in inches.")]
        public float stickRadiusInches = 0.5f;

        public bool ReelHeld { get; set; }
        public bool ReleaseHeld { get; set; }

        bool keyReel, keyRelease, mouseOverUi;
        int steerFinger = -1, lookFinger = -1;
        Vector2 steerOrigin;
        Vector2 lastLook;

        void Awake()
        {
            steerSensitivity = PlayerPrefs.GetFloat("steerSens", steerSensitivity);
            lookSensitivity = PlayerPrefs.GetFloat("lookSens", lookSensitivity);
            invertY = PlayerPrefs.GetInt("invertY", invertY ? 1 : 0) == 1;
        }

        public void SaveSettings()
        {
            PlayerPrefs.SetFloat("steerSens", steerSensitivity);
            PlayerPrefs.SetFloat("lookSens", lookSensitivity);
            PlayerPrefs.SetInt("invertY", invertY ? 1 : 0);
        }

        float StickRadiusPx => Mathf.Max(60f, (Screen.dpi > 0 ? Screen.dpi : 160f) * stickRadiusInches);

        void Update()
        {
            Vector2 steer = kite.SteerInput;
            bool steering = false;

            for (int i = 0; i < Input.touchCount; i++)
            {
                Touch t = Input.GetTouch(i);
                bool rightSide = t.position.x > Screen.width * 0.4f;

                if (t.phase == TouchPhase.Began)
                {
                    if (UnityEngine.EventSystems.EventSystem.current != null &&
                        UnityEngine.EventSystems.EventSystem.current.IsPointerOverGameObject(t.fingerId)) continue; // tapped a UI button
                    if (rightSide && steerFinger < 0) { steerFinger = t.fingerId; steerOrigin = t.position; }
                    else if (!rightSide && lookFinger < 0) { lookFinger = t.fingerId; }
                }

                if (t.fingerId == steerFinger)
                {
                    if (t.phase == TouchPhase.Ended || t.phase == TouchPhase.Canceled) steerFinger = -1;
                    else { steer = StickToSteer(t.position - steerOrigin); steering = true; }
                }
                else if (t.fingerId == lookFinger)
                {
                    if (t.phase == TouchPhase.Ended || t.phase == TouchPhase.Canceled) lookFinger = -1;
                    else cam.AddLook(t.deltaPosition * 0.12f * lookSensitivity, invertY);
                }
            }

#if UNITY_EDITOR || UNITY_STANDALONE
            if (Input.touchCount == 0)
            {
                if (Input.GetMouseButtonDown(0))
                {
                    steerOrigin = Input.mousePosition;
                    mouseOverUi = UnityEngine.EventSystems.EventSystem.current != null &&
                                  UnityEngine.EventSystems.EventSystem.current.IsPointerOverGameObject();
                }
                if (Input.GetMouseButton(0) && !mouseOverUi) { steer = StickToSteer((Vector2)Input.mousePosition - steerOrigin); steering = true; }
                if (Input.GetMouseButton(1))
                    cam.AddLook(new Vector2(Input.GetAxis("Mouse X"), Input.GetAxis("Mouse Y")) * 2f * lookSensitivity, invertY);
            }
            keyReel = Input.GetKey(KeyCode.R);
            keyRelease = Input.GetKey(KeyCode.F);
#endif

            // Stick released: ease back to neutral.
            if (!steering) steer = Vector2.Lerp(steer, Vector2.zero, 1f - Mathf.Exp(-10f * Time.deltaTime));

            kite.SteerInput = steer;
            kite.ReelInput = ((ReelHeld || keyReel) ? 1f : 0f) - ((ReleaseHeld || keyRelease) ? 1f : 0f);
        }

        Vector2 StickToSteer(Vector2 delta)
        {
            Vector2 v = delta / StickRadiusPx * steerSensitivity;
            if (invertY) v.y = -v.y;
            return Vector2.ClampMagnitude(v, 1f);
        }
    }
}
