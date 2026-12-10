using UnityEngine;

namespace PatangKapoChe
{
    /// <summary>Optional audio: assign clips in the inspector (any may be left empty). Wind loop volume follows wind speed.</summary>
    public class AudioManager : MonoBehaviour
    {
        public static AudioManager Instance { get; private set; }

        public AudioClip windLoop, uiClick, kiteCut, caughtKite, win, lose, music;
        [Range(0, 1)] public float sfxVolume = 1f, musicVolume = 0.4f;
        public WindSystem wind;
        public KiteController[] kites;

        AudioSource sfx, windSrc, musicSrc;

        void Awake()
        {
            Instance = this;
            sfx = gameObject.AddComponent<AudioSource>();
            windSrc = gameObject.AddComponent<AudioSource>(); windSrc.loop = true; windSrc.clip = windLoop;
            musicSrc = gameObject.AddComponent<AudioSource>(); musicSrc.loop = true; musicSrc.clip = music;
            musicSrc.volume = musicVolume;
        }

        void Start()
        {
            if (windLoop) windSrc.Play();
            if (music) musicSrc.Play();
            foreach (var k in kites) if (k) k.StringCut += _ => Play(kiteCut);
            MatchManager.MatchEnded += OnEnd;
        }

        void OnDestroy() { MatchManager.MatchEnded -= OnEnd; }

        void OnEnd(MatchResultData d) { Play(d.result == "win" ? win : lose); }

        void Update()
        {
            if (wind && windLoop) windSrc.volume = Mathf.Clamp01(wind.CurrentSpeed / 14f) * 0.6f * sfxVolume;
        }

        public void Play(AudioClip c) { if (c) sfx.PlayOneShot(c, sfxVolume); }
        public void Click() { Play(uiClick); }
    }
}
