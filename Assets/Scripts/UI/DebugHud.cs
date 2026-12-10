using UnityEngine;

namespace PatangKapoChe
{
    /// <summary>Throw-away prototype HUD (IMGUI) for tuning on a phone. Replace with real UI in Phase 2.</summary>
    public class DebugHud : MonoBehaviour
    {
        public KiteController player;
        public StringCombat playerCombat;
        public StringCombat enemyCombat;
        public PlayerInput input;
        public MatchManager match;
        public WindSystem wind;

        void OnGUI()
        {
            float s = Screen.height / 540f;
            GUI.matrix = Matrix4x4.Scale(new Vector3(s, s, 1));
            float w = Screen.width / s, h = Screen.height / s;

            GUI.Label(new Rect(10, 8, 400, 120),
                $"Wind {wind.CurrentSpeed:0.0} m/s @ {wind.CurrentYawDeg:0}°\n" +
                $"String {player.StringLength:0} m   Tension {player.Tension:0} N\n" +
                $"Altitude {player.Altitude:0} m\n" +
                $"Score {match.Score}   Cuts {match.Cuts}   Catches {match.Catches}");

            Bar(new Rect(w - 210, 10, 200, 14), playerCombat ? playerCombat.Health01 : 0, Color.green, "You");
            Bar(new Rect(w - 210, 30, 200, 14), enemyCombat ? enemyCombat.Health01 : 0, Color.red, "Enemy");

            bool reel = GUI.RepeatButton(new Rect(10, h - 90, 110, 80), "REEL IN");
            bool rel = GUI.RepeatButton(new Rect(130, h - 90, 110, 80), "RELEASE");
            if (Event.current.type == EventType.Repaint || Event.current.type == EventType.Layout)
            {
                input.ReelHeld = reel;
                input.ReleaseHeld = rel;
            }

            if (match.Finished)
                GUI.Box(new Rect(w / 2 - 120, h / 2 - 40, 240, 80), match.Result == "win" ? "YOU WIN!\nScore " + match.Score : "KITE CUT!\nYou lose");
        }

        static void Bar(Rect r, float v, Color c, string label)
        {
            Color old = GUI.color;
            GUI.color = Color.black; GUI.DrawTexture(r, Texture2D.whiteTexture);
            GUI.color = c; GUI.DrawTexture(new Rect(r.x, r.y, r.width * v, r.height), Texture2D.whiteTexture);
            GUI.color = old; GUI.Label(r, label);
        }
    }
}
