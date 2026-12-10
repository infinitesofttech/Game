using System;
using UnityEngine;

namespace PatangKapoChe
{
    /// <summary>Maps server kite codes (basic, chand, guddi, kapo) to local KiteConfig assets and applies the equipped one.</summary>
    public class KiteLoadout : MonoBehaviour
    {
        [Serializable] public class Entry { public string code; public KiteConfig config; }

        public KiteController playerKite;
        public Entry[] kites;

        public void Apply(string code)
        {
            if (playerKite == null || string.IsNullOrEmpty(code)) return;
            foreach (var e in kites)
                if (e.code == code && e.config != null) { playerKite.SetConfig(e.config); return; }
        }
    }
}
