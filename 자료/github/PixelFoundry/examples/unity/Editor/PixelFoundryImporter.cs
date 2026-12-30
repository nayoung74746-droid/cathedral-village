#if UNITY_EDITOR
using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Security.Cryptography;
using System.Text;
using UnityEditor;
using UnityEditor.U2D.Sprites;
using UnityEngine;

namespace PixelFoundry.Editor
{
    // Requires Unity's 2D Sprite package. Select portable/catalog.json in the Project window.
    public static class PixelFoundryImporter
    {
        private const string Menu = "Assets/PixelFoundry/Import selected catalog";
        private const string GeneratedMarker = "PixelFoundry generated animation v1";

        [Serializable] private class Catalog { public string schema; public int tileSize; public Page[] pages; public Clip[] clips; }
        [Serializable] private class Page { public string image; public int width; public int height; public Entry[] sprites; }
        [Serializable] private class Entry { public string key; public int[] rect; public int[] pivot; }
        [Serializable] private class Clip { public string owner; public string name; public string[] frames; public int[] durationsMs; public bool loop; }

        [MenuItem(Menu, true)]
        private static bool CanImport()
        {
            string path = AssetDatabase.GetAssetPath(Selection.activeObject);
            return Selection.activeObject is TextAsset && Path.GetFileName(path) == "catalog.json";
        }

        [MenuItem(Menu)]
        private static void Import()
        {
            var text = (TextAsset)Selection.activeObject;
            var catalog = JsonUtility.FromJson<Catalog>(text.text);
            if (catalog == null || catalog.schema != "PixelFoundry portable 1" || catalog.tileSize <= 0)
                throw new InvalidDataException("Select the PixelFoundry portable/catalog.json file.");
            string folder = Path.GetDirectoryName(AssetDatabase.GetAssetPath(text)).Replace('\\', '/');
            var sprites = new Dictionary<string, Sprite>(StringComparer.Ordinal);
            foreach (var page in catalog.pages)
                ImportPage(folder, page, catalog.tileSize, sprites);

            string target = EnsureFolder(folder, "PixelFoundryGenerated");
            foreach (var clip in catalog.clips)
                ImportClip(EnsureFolder(target, clip.owner), clip, sprites);
            AssetDatabase.SaveAssets();
            Debug.Log($"PixelFoundry imported {sprites.Count} sprites and {catalog.clips.Length} animation clips into {folder}.");
        }

        private static string EnsureFolder(string parent, string name)
        {
            if (String.IsNullOrEmpty(name) || name == "." || name == ".." || name.IndexOfAny(new[] { '/', '\\' }) >= 0)
                throw new InvalidDataException("Invalid catalog folder: " + name);
            string path = parent + "/" + name;
            if (!AssetDatabase.IsValidFolder(path) && String.IsNullOrEmpty(AssetDatabase.CreateFolder(parent, name)))
                throw new IOException("Could not create folder " + path);
            return path;
        }

        private static GUID StableID(string key)
        {
            using (var sha = SHA256.Create())
            {
                var hash = sha.ComputeHash(Encoding.UTF8.GetBytes("PixelFoundry/" + key));
                return new GUID(BitConverter.ToString(hash, 0, 16).Replace("-", "").ToLowerInvariant());
            }
        }

        private static string SpriteName(string key)
        {
            return Path.ChangeExtension(key, null).Replace("/", "__");
        }

        private static void ImportPage(string folder, Page page, int pixelsPerUnit, Dictionary<string, Sprite> sprites)
        {
            if (Path.GetFileName(page.image) != page.image)
                throw new InvalidDataException("Invalid page filename: " + page.image);
            string path = folder + "/" + page.image;
            var importer = AssetImporter.GetAtPath(path) as TextureImporter;
            if (importer == null)
                throw new FileNotFoundException("Copy this atlas PNG alongside catalog.json", path);
            importer.textureType = TextureImporterType.Sprite;
            importer.spriteImportMode = SpriteImportMode.Multiple;
            importer.spritePixelsPerUnit = pixelsPerUnit;
            importer.mipmapEnabled = false;
            importer.alphaIsTransparency = false;
            importer.filterMode = FilterMode.Point;
            importer.wrapMode = TextureWrapMode.Clamp;
            importer.npotScale = TextureImporterNPOTScale.None;
            importer.textureCompression = TextureImporterCompression.Uncompressed;
            importer.maxTextureSize = Mathf.NextPowerOfTwo(Math.Max(page.width, page.height));
            var settings = new TextureImporterSettings();
            importer.ReadTextureSettings(settings);
            settings.spriteMeshType = SpriteMeshType.FullRect;
            importer.SetTextureSettings(settings);
            importer.SaveAndReimport();

            var factories = new SpriteDataProviderFactories();
            factories.Init();
            var provider = factories.GetSpriteEditorDataProviderFromObject(importer);
            if (provider == null)
                throw new InvalidOperationException("Enable Unity's 2D Sprite package to slice " + path);
            provider.InitSpriteEditorDataProvider();
            var existing = provider.GetSpriteRects().ToDictionary(r => r.name, r => r.spriteID);
            var rects = new List<SpriteRect>();
            var ids = new List<SpriteNameFileIdPair>();
            foreach (var entry in page.sprites)
            {
                int x = entry.rect[0], y = entry.rect[1], w = entry.rect[2], h = entry.rect[3];
                if (w <= 0 || h <= 0 || x < 0 || y < 0 || x + w > page.width || y + h > page.height)
                    throw new InvalidDataException("Out-of-bounds sprite: " + entry.key);
                string name = SpriteName(entry.key);
                GUID id = existing.TryGetValue(name, out var previous) ? previous : StableID(entry.key);
                rects.Add(new SpriteRect {
                    name = name, spriteID = id, alignment = SpriteAlignment.Custom,
                    rect = new Rect(x, page.height - y - h, w, h),
                    pivot = new Vector2(entry.pivot[0] / (float)w, 1f - entry.pivot[1] / (float)h)
                });
                ids.Add(new SpriteNameFileIdPair(name, id));
            }
            provider.SetSpriteRects(rects.ToArray());
            var idProvider = provider.GetDataProvider<ISpriteNameFileIdDataProvider>();
            idProvider.SetNameFileIdPairs(ids);
            provider.Apply();
            importer.SaveAndReimport();
            var texture = AssetDatabase.LoadAssetAtPath<Texture2D>(path);
            if (!texture || texture.width != page.width || texture.height != page.height)
                throw new InvalidDataException("Check platform texture overrides for " + path);
            var loaded = AssetDatabase.LoadAllAssetsAtPath(path).OfType<Sprite>().ToDictionary(s => s.name);
            foreach (var entry in page.sprites)
                sprites.Add(entry.key, loaded[SpriteName(entry.key)]);
        }

        private static void ImportClip(string folder, Clip spec, Dictionary<string, Sprite> sprites)
        {
            if (Path.GetFileName(spec.name) != spec.name || spec.frames.Length == 0 || spec.frames.Length != spec.durationsMs.Length)
                throw new InvalidDataException("Invalid clip: " + spec.name);
            string path = folder + "/" + spec.name + ".anim";
            var clip = AssetDatabase.LoadAssetAtPath<AnimationClip>(path);
            if (AssetDatabase.LoadMainAssetAtPath(path) != null &&
                (clip == null || AssetImporter.GetAtPath(path).userData != GeneratedMarker))
                throw new IOException("A user-created asset already exists at " + path);
            bool create = clip == null;
            if (create)
                clip = new AnimationClip();
            // All source timings are integer milliseconds.
            clip.frameRate = 1000f;
            var keys = new ObjectReferenceKeyframe[spec.frames.Length + 1];
            int elapsedMs = 0;
            for (int i = 0; i < spec.frames.Length; i++)
            {
                if (spec.durationsMs[i] <= 0)
                    throw new InvalidDataException("Invalid duration in " + spec.name);
                keys[i] = new ObjectReferenceKeyframe { time = elapsedMs / 1000f, value = sprites[spec.frames[i]] };
                elapsedMs += spec.durationsMs[i];
            }
            keys[keys.Length - 1] = new ObjectReferenceKeyframe {
                time = elapsedMs / 1000f, value = spec.loop ? keys[0].value : keys[keys.Length - 2].value
            };
            var binding = EditorCurveBinding.PPtrCurve("", typeof(SpriteRenderer), "m_Sprite");
            AnimationUtility.SetObjectReferenceCurve(clip, binding, keys);
            var settings = AnimationUtility.GetAnimationClipSettings(clip);
            settings.loopTime = spec.loop;
            AnimationUtility.SetAnimationClipSettings(clip, settings);
            if (create)
            {
                AssetDatabase.CreateAsset(clip, path);
                var asset = AssetImporter.GetAtPath(path);
                asset.userData = GeneratedMarker;
                AssetDatabase.WriteImportSettingsIfDirty(path);
            }
            EditorUtility.SetDirty(clip);
        }
    }
}
#endif
