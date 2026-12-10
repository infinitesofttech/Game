using UnityEngine;
using UnityEngine.EventSystems;
using UnityEngine.Events;
using UnityEngine.UI;

namespace PatangKapoChe
{
    /// <summary>Tiny helpers to build uGUI from code, so no scene/prefab authoring is needed for the prototype UI.</summary>
    public static class UiKit
    {
        static Font font;
        /// <summary>Set to a Hindi/Gujarati-capable font when those languages are active.</summary>
        public static Font Override;
        public static Font Font => Override ? Override : (font ? font : (font = Resources.GetBuiltinResource<Font>("LegacyRuntime.ttf")));

        public static readonly Color Saffron = new Color(1f, 0.6f, 0.1f);
        public static readonly Color Dark = new Color(0.08f, 0.1f, 0.18f, 0.92f);
        public static readonly Color Panel = new Color(0.14f, 0.17f, 0.28f, 0.95f);

        public static RectTransform Rect(Transform parent, string name, Vector2 min, Vector2 max)
        {
            var go = new GameObject(name, typeof(RectTransform));
            var rt = (RectTransform)go.transform;
            rt.SetParent(parent, false);
            rt.anchorMin = min; rt.anchorMax = max;
            rt.offsetMin = rt.offsetMax = Vector2.zero;
            return rt;
        }

        public static Image Box(Transform parent, string name, Vector2 min, Vector2 max, Color c)
        {
            var rt = Rect(parent, name, min, max);
            var img = rt.gameObject.AddComponent<Image>();
            img.color = c;
            return img;
        }

        public static Text Label(Transform parent, string text, int size, Vector2 min, Vector2 max,
                                 TextAnchor align = TextAnchor.MiddleCenter, Color? color = null)
        {
            var rt = Rect(parent, "Label", min, max);
            var t = rt.gameObject.AddComponent<Text>();
            t.font = Font; t.text = text; t.fontSize = size; t.alignment = align;
            t.color = color ?? Color.white;
            t.horizontalOverflow = HorizontalWrapMode.Wrap;
            t.verticalOverflow = VerticalWrapMode.Overflow;
            t.raycastTarget = false;
            return t;
        }

        public static Button Button(Transform parent, string text, Vector2 min, Vector2 max, UnityAction onClick,
                                    Color? color = null, int size = 36)
        {
            var img = Box(parent, "Btn_" + text, min, max, color ?? Saffron);
            var b = img.gameObject.AddComponent<Button>();
            b.targetGraphic = img;
            if (onClick != null) b.onClick.AddListener(onClick);
            Label(img.transform, text, size, Vector2.zero, Vector2.one, TextAnchor.MiddleCenter, Color.black);
            return b;
        }

        /// <summary>Button that reports held state (for reel / release).</summary>
        public static Button HoldButton(Transform parent, string text, Vector2 min, Vector2 max,
                                        System.Action<bool> held, Color? color = null)
        {
            var b = Button(parent, text, min, max, null, color, 30);
            var trig = b.gameObject.AddComponent<EventTrigger>();
            Add(trig, EventTriggerType.PointerDown, () => held(true));
            Add(trig, EventTriggerType.PointerUp, () => held(false));
            Add(trig, EventTriggerType.PointerExit, () => held(false));
            return b;
        }

        static void Add(EventTrigger t, EventTriggerType type, System.Action a)
        {
            var e = new EventTrigger.Entry { eventID = type };
            e.callback.AddListener(_ => a());
            t.triggers.Add(e);
        }

        /// <summary>Horizontal bar; returns the fill rect. Set fill.anchorMax = (value, 1).</summary>
        public static RectTransform Bar(Transform parent, Vector2 min, Vector2 max, Color fill)
        {
            var bg = Box(parent, "Bar", min, max, new Color(0, 0, 0, 0.6f));
            var f = Box(bg.transform, "Fill", Vector2.zero, Vector2.one, fill);
            return f.rectTransform;
        }

        public static void Clear(Transform t)
        {
            for (int i = t.childCount - 1; i >= 0; i--) Object.Destroy(t.GetChild(i).gameObject);
        }
    }
}
