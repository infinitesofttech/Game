#if UNITY_EDITOR
using System.IO;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;

namespace PatangKapoChe.EditorTools
{
    /// <summary>
    /// One-click setup: Patang Kapo Che > Build Playable Scene.
    /// Creates kite/AI data assets, a rooftop city, wind, player + enemy kites, camera, UI and managers,
    /// saves Assets/Scenes/Game.unity and adds it to Build Settings. Placeholder art only (primitives).
    /// </summary>
    public static class SceneBuilder
    {
        const string DataDir = "Assets/Data";
        const string ScenePath = "Assets/Scenes/Game.unity";

        [MenuItem("Patang Kapo Che/Build Playable Scene")]
        public static void Build()
        {
            if (!EditorUtility.DisplayDialog("Patang Kapo Che", "Create the playable scene (Assets/Scenes/Game.unity) and data assets? Existing ones with the same name are replaced.", "Build", "Cancel")) return;

            Directory.CreateDirectory(DataDir);
            Directory.CreateDirectory("Assets/Scenes");

            var kiteCfgs = new[]
            {
                MakeKite("basic",    "Basic Patang",  0.30f, 30f, 4.0f, 1.0f, 100f),
                MakeKite("chand",    "Chand Tara",    0.28f, 28f, 4.0f, 1.1f, 105f),
                MakeKite("guddi",    "Guddi Racer",   0.26f, 26f, 5.5f, 1.2f, 110f),
                MakeKite("champion", "Kapo Champion", 0.32f, 30f, 4.0f, 1.5f, 130f),
            };
            var easy = MakeAI("Easy", 1.5f, 10f, 5f, 0.5f, 1);
            easy.retreatHealth = 0.1f; EditorUtility.SetDirty(easy);
            var aiKiteCfg = MakeKite("ai_easy", "AI Kite", 0.28f, 28f, 4.0f, 0.55f, 85f); // weaker string so the player can win
            MakeAI("Medium", 2.5f, 6f, 6f, 0.6f, 2);
            MakeAI("Hard", 4f, 2.5f, 8f, 0.7f, 3);

            var scene = EditorSceneManager.NewScene(NewSceneSetup.DefaultGameObjects, NewSceneMode.Single);

            // Remove the default camera + light; we create our own.
            foreach (var go in scene.GetRootGameObjects()) Object.DestroyImmediate(go);

            var lightGo = new GameObject("Sun");
            var light = lightGo.AddComponent<Light>();
            light.type = LightType.Directional; light.intensity = 1.1f; light.color = new Color(1f, 0.93f, 0.8f);
            lightGo.transform.rotation = Quaternion.Euler(45f, -30f, 0f);
            RenderSettings.fog = true; RenderSettings.fogMode = FogMode.Linear;
            RenderSettings.fogStartDistance = 150f; RenderSettings.fogEndDistance = 700f;
            RenderSettings.fogColor = new Color(0.95f, 0.8f, 0.6f);

            // --- World ---
            BuildCity();
            var windGo = new GameObject("Wind");
            var wind = windGo.AddComponent<WindSystem>();

            var playerRoof = Roof("PlayerRoof", new Vector3(0, -0.5f, 0), new Color(0.75f, 0.45f, 0.3f));
            var enemyRoof = Roof("EnemyRoof", new Vector3(26, -0.5f, 0), new Color(0.35f, 0.5f, 0.7f));

            var eye = new GameObject("PlayerEye").transform;
            eye.position = new Vector3(0, 1.7f, 0);
            var enemyHand = new GameObject("EnemyHand").transform;
            enemyHand.position = new Vector3(26, 1.7f, 0);

            // --- Kites ---
            var playerKite = MakeKiteObject("PlayerKite", new Vector3(0, 25, 30), eye, kiteCfgs[0], wind, new Color(1f, 0.6f, 0.1f));
            var enemyKite = MakeKiteObject("EnemyKite", new Vector3(26, 25, 30), enemyHand, aiKiteCfg, wind, new Color(0.2f, 0.5f, 1f));
            var ai = enemyKite.gameObject.AddComponent<KiteAI>();
            ai.difficulty = easy; ai.target = playerKite;

            // --- Camera + input ---
            var camGo = new GameObject("Main Camera") { tag = "MainCamera" };
            var cam = camGo.AddComponent<Camera>();
            cam.farClipPlane = 1500f; cam.fieldOfView = 70f;
            camGo.AddComponent<AudioListener>();
            var fpc = camGo.AddComponent<FirstPersonCamera>();
            fpc.eye = eye; fpc.playerKite = playerKite;
            var input = camGo.AddComponent<PlayerInput>();
            input.kite = playerKite; input.cam = fpc;

            // --- Managers ---
            var mgr = new GameObject("Managers");
            var match = mgr.AddComponent<MatchManager>();
            match.player = playerKite; match.opponents.Add(enemyKite);
            var backend = mgr.AddComponent<BackendClient>();
            var loadout = mgr.AddComponent<KiteLoadout>();
            loadout.playerKite = playerKite;
            loadout.kites = new[]
            {
                new KiteLoadout.Entry { code = "basic", config = kiteCfgs[0] },
                new KiteLoadout.Entry { code = "chand", config = kiteCfgs[1] },
                new KiteLoadout.Entry { code = "guddi", config = kiteCfgs[2] },
                new KiteLoadout.Entry { code = "champion", config = kiteCfgs[3] },
            };
            var audio = mgr.AddComponent<AudioManager>();
            audio.wind = wind; audio.kites = new[] { playerKite, enemyKite };

            var ui = mgr.AddComponent<GameUI>();
            ui.player = playerKite;
            ui.playerCombat = playerKite.GetComponent<StringCombat>();
            ui.enemyCombat = enemyKite.GetComponent<StringCombat>();
            ui.input = input; ui.match = match; ui.wind = wind; ui.api = backend; ui.loadout = loadout;

            // Player settings for a landscape Android game.
            PlayerSettings.productName = "Patang Kapo Che";
            PlayerSettings.defaultInterfaceOrientation = UIOrientation.LandscapeLeft;
            PlayerSettings.SetApplicationIdentifier(UnityEditor.Build.NamedBuildTarget.Android, "com.patangkapoche.game");

            bool needRestart = EnsureLegacyInput();

            EditorSceneManager.MarkSceneDirty(scene);
            EditorSceneManager.SaveScene(scene, ScenePath);
            EditorBuildSettings.scenes = new[] { new EditorBuildSettingsScene(ScenePath, true) };
            AssetDatabase.SaveAssets();
            EditorUtility.DisplayDialog("Patang Kapo Che",
                "Scene built: " + ScenePath + "\n\n" +
                (needRestart ? "• Active Input Handling was switched to 'Both'. RESTART the Unity Editor once before pressing Play.\n" : "") +
                "• Set BackendClient.baseUrl on 'Managers' (or ignore: the game works offline).\n• Optional: assign a Noto Sans Gujarati/Devanagari font to GameUI.indicFont.", "OK");
        }

        /// <summary>The game reads touch via UnityEngine.Input, so Active Input Handling must be Old (0) or Both (2).</summary>
        static bool EnsureLegacyInput()
        {
            var assets = AssetDatabase.LoadAllAssetsAtPath("ProjectSettings/ProjectSettings.asset");
            if (assets == null || assets.Length == 0) return false;
            var so = new SerializedObject(assets[0]);
            var prop = so.FindProperty("activeInputHandler");
            if (prop == null || prop.intValue != 1) return false; // 1 = new Input System only
            prop.intValue = 2;
            so.ApplyModifiedProperties();
            AssetDatabase.SaveAssets();
            return true;
        }

        // ---------- helpers ----------
        static KiteConfig MakeKite(string code, string name, float area, float aoa, float turn, float sharp, float hp)
        {
            var c = ScriptableObject.CreateInstance<KiteConfig>();
            c.displayName = name; c.sailArea = area; c.angleOfAttackDeg = aoa; c.turnResponsiveness = turn;
            c.stringSharpness = sharp; c.stringHealth = hp;
            string path = $"{DataDir}/Kite_{code}.asset";
            AssetDatabase.DeleteAsset(path);
            AssetDatabase.CreateAsset(c, path);
            return c;
        }

        static AIDifficulty MakeAI(string name, float reaction, float noise, float saw, float along, int tier)
        {
            var a = ScriptableObject.CreateInstance<AIDifficulty>();
            a.displayName = name; a.reaction = reaction; a.aimNoise = noise; a.sawAmplitude = saw;
            a.aimAlongString = along; a.rewardTier = tier;
            string path = $"{DataDir}/AI_{name}.asset";
            AssetDatabase.DeleteAsset(path);
            AssetDatabase.CreateAsset(a, path);
            return a;
        }

        static Shader LitShader()
        {
            return Shader.Find("Universal Render Pipeline/Lit") ?? Shader.Find("Standard") ?? Shader.Find("Sprites/Default");
        }

        static Material Mat(Color c, bool unlit = false)
        {
            Shader sh = unlit ? (Shader.Find("Universal Render Pipeline/Unlit") ?? Shader.Find("Unlit/Color") ?? LitShader()) : LitShader();
            var m = new Material(sh) { color = c };
            if (m.HasProperty("_BaseColor")) m.SetColor("_BaseColor", c);
            return m;
        }

        static Transform Roof(string name, Vector3 pos, Color c)
        {
            var go = GameObject.CreatePrimitive(PrimitiveType.Cube);
            go.name = name; go.transform.position = pos; go.transform.localScale = new Vector3(24, 1, 24);
            go.GetComponent<Renderer>().sharedMaterial = SaveMat(name, c);
            // 1 m parapet walls
            foreach (var (dx, dz, sx, sz) in new[] { (0f, 11.5f, 24f, 1f), (0f, -11.5f, 24f, 1f), (11.5f, 0f, 1f, 24f), (-11.5f, 0f, 1f, 24f) })
            {
                var w = GameObject.CreatePrimitive(PrimitiveType.Cube);
                w.name = name + "_Wall"; w.transform.SetParent(go.transform, false);
                w.transform.localPosition = new Vector3(dx / 24f, 1.0f, dz / 24f);
                w.transform.localScale = new Vector3(sx / 24f, 1.0f, sz / 24f);
                w.GetComponent<Renderer>().sharedMaterial = SaveMat(name + "_Wall", c * 0.85f);
            }
            return go.transform;
        }

        static void BuildCity()
        {
            var ground = GameObject.CreatePrimitive(PrimitiveType.Plane);
            ground.name = "Ground"; ground.transform.position = new Vector3(20, -30, 40); ground.transform.localScale = new Vector3(100, 1, 100);
            ground.GetComponent<Renderer>().sharedMaterial = SaveMat("Ground", new Color(0.45f, 0.4f, 0.35f));

            var rng = new System.Random(7);
            var parent = new GameObject("City").transform;
            for (int i = 0; i < 140; i++)
            {
                float x = (float)(rng.NextDouble() * 500 - 230);
                float z = (float)(rng.NextDouble() * 500 - 200);
                if (Mathf.Abs(x - 20) < 40 && Mathf.Abs(z) < 25) continue; // keep the two rooftops clear
                float h = 10 + (float)rng.NextDouble() * 40;
                var b = GameObject.CreatePrimitive(PrimitiveType.Cube);
                b.name = "Building"; b.transform.SetParent(parent, false);
                b.transform.position = new Vector3(x, h * 0.5f - 30, z);
                b.transform.localScale = new Vector3(8 + (float)rng.NextDouble() * 14, h, 8 + (float)rng.NextDouble() * 14);
                Color c = Color.HSVToRGB((float)rng.NextDouble(), 0.35f, 0.85f);
                b.GetComponent<Renderer>().sharedMaterial = SaveMat("Building" + (i % 12), Color.HSVToRGB((i % 12) / 12f, 0.35f, 0.85f));
            }
        }

        // Materials must be saved as assets so they survive in the saved scene.
        static Material SaveMat(string name, Color c, bool unlit = false)
        {
            string path = $"{DataDir}/Mat_{name}.mat";
            var existing = AssetDatabase.LoadAssetAtPath<Material>(path);
            if (existing != null) { existing.color = c; if (existing.HasProperty("_BaseColor")) existing.SetColor("_BaseColor", c); return existing; }
            var m = Mat(c, unlit);
            AssetDatabase.CreateAsset(m, path);
            return m;
        }

        static Mesh KiteMesh()
        {
            const string path = DataDir + "/KiteMesh.asset";
            var existing = AssetDatabase.LoadAssetAtPath<Mesh>(path);
            if (existing != null) return existing;
            var m = new Mesh { name = "KiteMesh" };
            m.vertices = new[] { new Vector3(0, 0.6f, 0), new Vector3(0.4f, 0, 0), new Vector3(0, -0.5f, 0), new Vector3(-0.4f, 0, 0) };
            m.uv = new[] { new Vector2(0.5f, 1), new Vector2(1, 0.5f), new Vector2(0.5f, 0), new Vector2(0, 0.5f) };
            m.triangles = new[] { 0, 1, 2, 0, 2, 3, 0, 2, 1, 0, 3, 2 }; // both faces
            m.RecalculateNormals(); m.RecalculateBounds();
            AssetDatabase.CreateAsset(m, path);
            return m;
        }

        static KiteController MakeKiteObject(string name, Vector3 pos, Transform anchor, KiteConfig cfg, WindSystem wind, Color color)
        {
            var go = new GameObject(name);
            go.transform.position = pos;
            var visual = new GameObject("Sail"); visual.transform.SetParent(go.transform, false);
            visual.transform.localScale = new Vector3(2.6f, 2.6f, 1f); // bigger than real so it is visible at distance
            visual.AddComponent<MeshFilter>().sharedMesh = KiteMesh();
            visual.AddComponent<MeshRenderer>().sharedMaterial = SaveMat("Kite_" + name, color, true);

            var kite = go.AddComponent<KiteController>(); // adds Rigidbody
            kite.config = cfg; kite.anchor = anchor; kite.wind = wind;
            go.AddComponent<StringCombat>();

            var lineGo = new GameObject(name + "_String");
            var lr = lineGo.AddComponent<LineRenderer>();
            lr.widthMultiplier = 0.06f; lr.numCapVertices = 2;
            var lm = new Material(Shader.Find("Sprites/Default")) { color = new Color(1, 1, 1, 0.9f) };
            AssetDatabase.CreateAsset(lm, $"{DataDir}/Mat_{name}_String.mat");
            lr.sharedMaterial = lm;
            var sl = lineGo.AddComponent<StringLine>(); sl.kite = kite;
            return kite;
        }
    }
}
#endif
