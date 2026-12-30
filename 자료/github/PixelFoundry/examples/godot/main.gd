extends Node2D

const STYLES := ["A", "B", "C"]
const SPEED := 60.0
const STRIDE := 28.0
const CAT_SPEED := 22.0
const CAT_STRIDE := 22.0
const CAT_PAUSE := 1.22
const CAT_ACCELERATION := 80.0
const HEADINGS := ["e", "se", "s", "sw", "w", "nw", "n", "ne"]
const TOOLS := ["", "copper-can", "willow-rod", "orchard-billhook", "linden-shield", "broad-hoe", "iron-pickaxe", "apprentice-bow"]
# Hand anchors in the character's 64-pixel animation cells.
const WALK_HAND := {
	"s": [[23,38],[22,39],[24,39],[22,40],[20,41],[20,42],[20,40],[20,38]],
	"se": [[45,40],[43,40],[43,38],[39,37],[38,37],[38,39],[39,39],[43,39]],
	"e": [[37,39],[36,40],[33,39],[29,39],[27,40],[28,41],[31,40],[35,39]],
	"ne": [[43,37],[42,39],[39,39],[38,40],[36,42],[37,42],[40,40],[42,38]],
	"n": [[43,37],[43,38],[42,38],[43,40],[40,42],[41,43],[42,41],[41,38]],
	"nw": [[28,42],[27,42],[24,40],[22,38],[21,37],[21,39],[24,39],[26,40]],
	"w": [[26,39],[27,40],[30,39],[34,39],[36,40],[35,41],[32,40],[28,39]],
	"sw": [[26,38],[25,40],[24,40],[21,40],[19,41],[20,41],[21,39],[25,38]]
}
const REST_HAND := {"s":[23,38],"se":[40,38],"e":[31,39],"ne":[39,39],
	"n":[41,38],"nw":[25,39],"w":[31,39],"sw":[23,39]}
const FOOTPRINT := {
	"tree": Rect2(-11, -9, 22, 9),
	"house": Rect2(-58, -29, 116, 28),
	"human": Rect2(-4, -4, 8, 4)
}

@onready var objects: Node2D = $Objects
@onready var floor_props: Node2D = $FloorProps
@onready var ground_shadows: Node2D = $GroundShadows
@onready var camera: Camera2D = $Camera
@onready var dialogue: PanelContainer = $Interface/Dialogue
@onready var barriers: Node2D = $MapCollision
var player: CharacterBody2D
var cat: Node2D
var scene_data: Dictionary
var pilot: Dictionary
var regions: Dictionary
var region := "farm"
var patrols: Array[Dictionary] = []
var vitality := 4
var field_flash := 0.0
var regain_delay := 0.0
var entry_point := Vector2.ZERO
var effect_art := {}
var catalog: Array
var style := "A"
var textures := {}
var terrain_cells: Array = []
var animated_tiles: Array = []
var tile_clock_ms := 0.0
var atmosphere_ms := 0.0
var fireflies: Array[Dictionary] = []
var wind_sprites := {}
var map_size := Vector2(480, 256)
var shadow_by_body := {}
var artwork_cache := {}
var facing := "s"
var gait_phase := 0.0
var player_moving := false
var touring := false
var tour: Array[Vector2] = []
var tour_index := 0
var rejoin: PackedVector2Array
var rejoin_index := 0
var cat_route: Array[Vector2] = []
var cat_target := 1
var cat_step := 1
var cat_wait := CAT_PAUSE
var cat_speed := 0.0
var cat_facing := "e"
var cat_phase := 0.0
var cat_moving := false
var crop_stages := {}
var inventory := {"seed-packet":1, "botany-journal":1}
var night := false
var raining := false
var rain_frames: Array[Texture2D] = []
var rain_step_ms := 75
var notice_seconds := 0.0
var action := &""
var pending_effect: Callable
var herbalist: CharacterBody2D
var herb_route: Array[Vector2] = []
var herb_target := 1
var herb_step := 1
var herb_wait := 1.8
var herb_facing := "s"
var herb_phase := 0.0
var tool_index := 0
var tool_data := {}
var held_tool: Sprite2D


func _ready() -> void:
	texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
	pilot = read_json("res://metadata/scene.json")
	if pilot.is_empty():
		push_error("Missing or invalid metadata/scene.json")
		return
	regions = read_json("res://metadata/regions.json").get("maps", {})
	catalog = read_json("res://metadata/manifest.json").get("assets", [])
	var panel_path := "res://library/dialogue-panel/base.png"
	if FileAccess.file_exists(panel_path) or ResourceLoader.exists(panel_path, "Texture2D"):
		var panel := StyleBoxTexture.new()
		panel.texture = texture_from_png(panel_path)
		for side in [SIDE_LEFT, SIDE_TOP, SIDE_RIGHT, SIDE_BOTTOM]:
			panel.set_texture_margin(side, 12)
			panel.set_content_margin(side, 10)
		dialogue.add_theme_stylebox_override("panel", panel)
		$Interface/Bag.add_theme_stylebox_override("panel", panel)
		$Interface/Dialogue/Row/Lines/Speaker.add_theme_color_override("font_color", Color("#6a3826"))
		$Interface/Dialogue/Row/Lines/Text.add_theme_color_override("font_color", Color("#332d22"))
	get_window().min_size = Vector2i(480, 256)
	load_region("farm", [], true)


func load_region(id: String, spawn: Array, auto_tour: bool) -> void:
	dialogue.hide()
	$Interface/Bag.hide()
	$Interface/Notice.hide()
	region = id
	scene_data = regions.get(id, pilot) if style == "A" else pilot
	atmosphere_ms = 0.0
	fireflies.clear()
	wind_sprites.clear()
	patrols.clear()
	for layer in [objects, floor_props, ground_shadows, barriers, $Effects]:
		for child: Node in layer.get_children():
			layer.remove_child(child)
			child.queue_free()
	shadow_by_body.clear()
	player = null
	held_tool = null
	cat = null
	herbalist = null
	herb_route.clear()
	herb_target = 1
	herb_step = 1
	herb_wait = 1.8
	herb_facing = "s"
	herb_phase = 0.0
	action = &""
	pending_effect = Callable()
	tour.clear()
	rejoin.clear()
	cat_route.clear()
	tour_index = 0
	cat_target = 1
	cat_step = 1
	cat_wait = .78
	cat_speed = 0.0
	cat_phase = 0.0
	cat_moving = false
	cat_facing = "e"
	gait_phase = 0.0
	player_moving = false
	facing = "s"
	var dimensions: Array = scene_data["size"]
	map_size = Vector2(float(dimensions[0]), float(dimensions[1]))
	for point: Array in scene_data.get("tour", []):
		tour.append(Vector2(float(point[0]), float(point[1])))
	for point: Array in scene_data.get("catRoute", []):
		cat_route.append(Vector2(float(point[0]), float(point[1])))
	if cat_route.size() >= 2 and cat_route[1].x < cat_route[0].x:
		cat_facing = "w"
	touring = auto_tour and tour.size() >= 2
	for values: Array in scene_data.get("barriers", []):
		var barrier := StaticBody2D.new()
		barriers.add_child(barrier)
		attach_rectangle(barrier, Rect2(float(values[0]), float(values[1]), float(values[2]), float(values[3])))
	for entry: Dictionary in scene_data["objects"]:
		add_placed_object(entry)
	if not player:
		add_placed_object({"kind":"human", "x":map_size.x / 2, "y":map_size.y / 2})
	if spawn.size() == 2:
		player.position = Vector2(float(spawn[0]), float(spawn[1]))
		player.reset_physics_interpolation()
		var shadow: Sprite2D = shadow_by_body[player]
		shadow.position = player.position
		shadow.reset_physics_interpolation()
	apply_style(style)
	update_vitals()
	entry_point = player.position
	build_firefly_habitat()
	if scene_data.has("ambient"):
		for j in 3:
			var position_px := Vector2((j+1)*map_size.x/4, map_size.y*(0.53+0.08*(j%2)))
			show_effect(str(scene_data.ambient), position_px, -1.0, 0.40)
	update_weather()
	update_camera()
	camera.reset_physics_interpolation()


func change_style(new_style: String) -> void:
	if new_style != style and not regions.is_empty() and (style == "A" or new_style == "A"):
		var at: Array = [player.position.x, player.position.y] if region == "farm" else []
		style = new_style
		load_region("farm", at, touring)
	else:
		apply_style(new_style)


func read_json(path: String) -> Dictionary:
	if FileAccess.file_exists(path):
		var value: Variant = JSON.parse_string(FileAccess.get_file_as_string(path))
		if value is Dictionary:
			return value
	return {}


func texture_from_png(path: String) -> Texture2D:
	if not path.begins_with("res://"):
		path = "res://" + path
	if textures.has(path):
		return textures[path]
	var texture: Texture2D
	# A fresh project may start before the editor has imported the PNGs.
	if ResourceLoader.exists(path, "Texture2D"):
		texture = ResourceLoader.load(path, "Texture2D") as Texture2D
	elif FileAccess.file_exists(path):
		var pixels := Image.new()
		if pixels.load_png_from_buffer(FileAccess.get_file_as_bytes(path)) == OK:
			texture = ImageTexture.create_from_image(pixels)
	if texture == null:
		push_error("Missing PNG: " + path)
	textures[path] = texture
	return texture


func add_placed_object(entry: Dictionary) -> void:
	var kind: String = entry["kind"]
	var rect: Rect2 = FOOTPRINT.get(kind, Rect2())
	if entry.get("id") == "herbalist":
		rect = Rect2(-5,-4,10,5)
	var box: Variant = entry.get("collision")
	if box is Array and box.size() == 4:
		rect = Rect2(float(box[0]), float(box[1]), float(box[2]), float(box[3]))
	var body: Node2D
	if kind == "human" and player == null:
		player = CharacterBody2D.new()
		player.motion_mode = CharacterBody2D.MOTION_MODE_FLOATING
		body = player
	elif entry.get("id") == "herbalist" and herbalist == null:
		herbalist = CharacterBody2D.new()
		herbalist.motion_mode = CharacterBody2D.MOTION_MODE_FLOATING
		body = herbalist
		for point: Array in entry.get("route", []):
			herb_route.append(Vector2(float(point[0]),float(point[1])))
	elif kind == "cat" and cat == null:
		cat = Node2D.new()
		body = cat
		rect = Rect2()
	elif entry.has("patrol"):
		body = AnimatableBody2D.new() if rect.has_area() else Node2D.new()
		if body is AnimatableBody2D and entry.has("animalMotion"):
			# This route already advances during the fixed physics tick. Deferring
			# its transform a second time conceals the step from the contact clock.
			(body as AnimatableBody2D).sync_to_physics=false
	elif rect.has_area():
		body = StaticBody2D.new()
	else:
		body = Node2D.new()
	body.set_meta("kind", kind)
	body.set_meta("entry", entry)
	body.position = Vector2(float(entry["x"]), float(entry["y"]))
	var on_floor: bool = entry.get("drawLayer") == "ground" or entry.get("id") == "fishing-pier"
	(floor_props if on_floor else objects).add_child(body)
	body.reset_physics_interpolation()
	var shadow := Sprite2D.new()
	shadow.centered = false
	shadow.position = body.position
	ground_shadows.add_child(shadow)
	shadow.reset_physics_interpolation()
	shadow_by_body[body] = shadow
	if rect.has_area():
		attach_rectangle(body, rect)
	var sprite := AnimatedSprite2D.new()
	sprite.name = "Artwork"
	sprite.centered = false
	body.add_child(sprite)
	if entry.has("patrol"):
		var motion: Dictionary = entry.get("animalMotion",{})
		var rest := float(motion.get("pause",0))*.65 if not motion.is_empty() else .35
		var first_dir := "s"
		if not motion.is_empty():
			first_dir = "w" if float(entry.patrol[1][0])<float(entry.x) else "e"
		patrols.append({"body":body, "data":entry, "target":1, "wait":rest, "cooldown":0.8,
				"strike":0.0, "hit":false, "stun":0.0, "hp":3, "heading":first_dir, "phase":0.0,
				"progress":0.0, "track_sign":1, "speed":float(motion.get("speed",0)) if motion.get("loop",false) else 0.0})
	if body == player:
		held_tool = Sprite2D.new()
		held_tool.name = "Equipment"
		held_tool.centered = false
		sprite.add_child(held_tool)


func attach_rectangle(body: Node2D, rect: Rect2) -> void:
	var shape := RectangleShape2D.new()
	shape.size = rect.size
	var collider := CollisionShape2D.new()
	collider.shape = shape
	collider.position = rect.get_center()
	body.add_child(collider)


func asset_record(kind: String) -> Dictionary:
	for entry: Dictionary in catalog:
		if entry.get("style") == style and entry.get("kind") == kind:
			return entry
	return {}


func apply_style(new_style: String) -> void:
	style = new_style
	get_window().title = "PixelFoundry  ·  " + style + "  ·  " + region.capitalize()
	var terrain_dir := "res://assets/%s/terrain/" % style
	terrain_cells.clear()
	animated_tiles.clear()
	for tile: Dictionary in scene_data["tiles"]:
		var position_px := Vector2(float(tile["x"]), float(tile["y"]))
		if tile.has("image") or tile.has("frames"):
			var sources: Array = tile.get("frames", [])
			var path := str(tile.get("image", sources.front() if not sources.is_empty() else ""))
			if path.is_empty(): continue
			terrain_cells.append([position_px, texture_from_png(path)])
			if sources.size() > 1:
				var images: Array = []
				for source: String in sources:
					images.append(texture_from_png(source))
				var timing := maxf(1.0, float(tile.get("timer", 160)))
				animated_tiles.append({"cell": terrain_cells.size()-1, "frames": images,
						"ms": timing, "phase": int(tile.get("phase", 0)), "index": -1})
			continue
		var variant := int(tile.get("variant", 0))
		var name_png := "base.png" if variant == 0 else "v%d.png" % variant
		terrain_cells.append([position_px, texture_from_png(terrain_dir + name_png)])
		var worn := int(tile.get("worn", 0))
		if worn != 0:
			terrain_cells.append([position_px, texture_from_png(terrain_dir + "worn/%d.png" % worn)])
	for detail: Dictionary in scene_data.get("details", []):
		var at := Vector2(float(detail["x"]), float(detail["y"]))
		var path := str(detail["image"]) if detail.has("image") else terrain_dir + "detail/%s.png" % detail["type"]
		terrain_cells.append([at, texture_from_png(path)])
	queue_redraw()
	for body: Node in floor_props.get_children() + objects.get_children():
		apply_body_art(body)
	if player:
		set_actor_pose(player, facing, player_moving, gait_phase)
		update_equipment()
	if cat and cat_route.size() >= 2:
		set_actor_pose(cat, cat_facing, cat_moving, cat_phase)


func apply_body_art(body: Node) -> void:
	var kind: String = body.get_meta("kind")
	var entry: Dictionary = body.get_meta("entry")
	var key := style + "/" + kind
	if kind == "human" and scene_data.has("playerAsset"):
		key += "/" + str(scene_data.playerAsset)
	if kind == "prop":
		if entry.get("growth", false) and crop_stages.has(entry.get("key")):
			entry = entry.duplicate()
			entry.image = entry.stageImages[crop_stages[entry.key]] if entry.has("stageImages") else "library/saffron-crocus/stages/%d.png" % crop_stages[entry.key]
		key += "/" + str(entry.get("id", "")) + "/" + str(entry.get("image", ""))
	if not artwork_cache.has(key):
		artwork_cache[key] = make_artwork(kind, entry)
	var artwork: Dictionary = artwork_cache[key]
	var sprite := body.get_node("Artwork") as AnimatedSprite2D
	wind_sprites.erase(sprite)
	sprite.sprite_frames = artwork["frames"]
	var override_pivot: Variant = entry.get("pivot")
	if override_pivot is Array and override_pivot.size() == 2:
		sprite.offset = -Vector2(float(override_pivot[0]), float(override_pivot[1]))
	else:
		sprite.offset = -Vector2(artwork["pivot"])
	sprite.animation = artwork["clip"]
	var shadow: Sprite2D = shadow_by_body[body]
	shadow.texture = artwork["shadow"]
	shadow.offset = sprite.offset
	if entry.has("animalMotion"):
		sprite.set_meta("native_pivot", -sprite.offset)
		sprite.offset.y-=float(entry.animalMotion.get("elevation",0))
	if sprite.animation == &"wind":
		sprite.pause()
		wind_sprites[sprite] = float(entry.x) * 4.0
		set_clip_phase(sprite, atmosphere_ms + wind_sprites[sprite])
	elif sprite.animation != &"base":
		sprite.play()


func set_clip_phase(sprite: AnimatedSprite2D, milliseconds: float) -> void:
	var frames := sprite.sprite_frames
	var clip := sprite.animation
	var total := 0.0
	for i in frames.get_frame_count(clip):
		total += frames.get_frame_duration(clip, i)
	if total <= 0.0: return
	var remaining := fposmod(milliseconds * frames.get_animation_speed(clip) / 1000.0, total)
	for i in frames.get_frame_count(clip):
		var duration := frames.get_frame_duration(clip, i)
		if remaining < duration:
			sprite.set_frame_and_progress(i, remaining / duration)
			return
		remaining -= duration


func make_artwork(kind: String, entry: Dictionary) -> Dictionary:
	var base_path := "res://assets/%s/%s/base.png" % [style, kind]
	var record := asset_record(kind)
	var shadow_path := "res://assets/%s/%s/shadow.png" % [style, kind]
	if kind == "human" and style == "A" and scene_data.has("playerAsset"):
		var folder := "res://library/%s/" % scene_data.playerAsset
		record = read_json(folder + "asset.json")
		base_path = record.get("image", folder+"base.png")
		shadow_path = folder+"shadow.png"
	if kind == "prop":
		var folder := "res://library/%s/" % entry.get("id", "")
		record = read_json(folder + "asset.json") if entry.has("id") else {}
		base_path = str(entry.get("image", folder + "base.png"))
		if entry.has("animalMotion"):
			base_path = str(entry.animalMotion.get("restImage",base_path))
		shadow_path = str(entry.get("shadow", folder + "shadow.png"))
		if not shadow_path.begins_with("res://"):
			shadow_path = "res://" + shadow_path
	var base := texture_from_png(base_path)
	var frames := SpriteFrames.new()
	frames.remove_animation(&"default")
	frames.add_animation(&"base")
	if base:
		frames.add_frame(&"base", base)
	var size := Vector2(0, 3) if base == null else base.get_size()
	var pivot := Vector2(floorf(size.x / 2.0), size.y - 3.0)
	var point: Variant = record.get("pivot")
	if point is Array and point.size() == 2:
		pivot = Vector2(float(point[0]), float(point[1]))
	var clip := &"base"
	var clips: Variant = record.get("animations", [])
	if not clips is Array:
		clips = []
	for animation: Dictionary in clips:
		var name_text := str(animation.get("name", ""))
		var paths: Array = animation.get("frames", [])
		var timings: Array = animation.get("durationsMs", [])
		if name_text.is_empty() or paths.is_empty() or timings.size() != paths.size():
			continue
		var anim := StringName(name_text)
		if frames.has_animation(anim):
			continue
		frames.add_animation(anim)
		frames.set_animation_speed(anim, 1000.0)
		frames.set_animation_loop(anim, bool(animation.get("loop", true)))
		for i in paths.size():
			var path := str(paths[i]).trim_prefix("res://")
			var tex := texture_from_png("res://" + path)
			if tex:
				frames.add_frame(anim, tex, maxf(1.0, float(timings[i])))
		var foliage_wind: bool = name_text == "wind"
		if (name_text == "idle" or foliage_wind or entry.get("displayClip")==name_text) and frames.get_frame_count(anim) > 0:
			clip = anim
	if kind in ["human", "cat"] or entry.get("id") == "herbalist":
		var directions := ["e","w"] if kind == "cat" else HEADINGS
		var directory := "res://library/herbalist" if entry.get("id")=="herbalist" else "res://assets/%s/%s" % [style,kind]
		if kind == "human" and style == "A" and scene_data.has("playerAsset"):
			directory = "res://library/%s" % scene_data.playerAsset
		for heading: String in directions:
			var rest_path := directory + "/facing/%s.png" % heading
			if FileAccess.file_exists(rest_path) or ResourceLoader.exists(rest_path, "Texture2D"):
				var anim := StringName("face-" + heading)
				frames.add_animation(anim)
				frames.add_frame(anim, texture_from_png(rest_path))
	var shadow: Texture2D
	if FileAccess.file_exists(shadow_path) or ResourceLoader.exists(shadow_path, "Texture2D"):
		shadow = texture_from_png(shadow_path)
	return {"frames": frames, "pivot": pivot, "clip": clip, "shadow": shadow}


func _draw() -> void:
	for cell: Array in terrain_cells:
		if cell[1] != null:
			draw_texture(cell[1], cell[0])


func _process(delta: float) -> void:
	atmosphere_ms += delta * 1000.0
	for sprite: AnimatedSprite2D in wind_sprites:
		set_clip_phase(sprite, atmosphere_ms + wind_sprites[sprite])
	update_fireflies()
	$Interface/Vitals.visible = not dialogue.visible and not $Interface/Bag.visible and $Interface/Vitals.get_meta("in_encounter",false)
	for effect in $Effects.get_children():
		var lifetime := float(effect.get_meta("lifetime", -1.0))
		if lifetime >= 0.0:
			lifetime -= delta
			if lifetime <= 0.0: effect.queue_free()
			else: effect.set_meta("lifetime", lifetime)
	tile_clock_ms += delta * 1000.0
	if $Interface/Rain.visible and not rain_frames.is_empty():
		$Interface/Rain.texture = rain_frames[floori(tile_clock_ms / rain_step_ms) % rain_frames.size()]
	if notice_seconds > 0.0:
		notice_seconds = maxf(0.0, notice_seconds - delta)
		if notice_seconds == 0.0: $Interface/Notice.hide()
	if animated_tiles.is_empty(): return
	var changed := false
	for tile: Dictionary in animated_tiles:
		var frames: Array = tile.frames
		var next := posmod(floori(tile_clock_ms / float(tile.ms)) + int(tile.phase), frames.size())
		if next != tile.index:
			tile.index = next
			terrain_cells[tile.cell][1] = frames[next]
			changed = true
	if changed: queue_redraw()


func interact() -> void:
	if style != "A" or player == null or action != &"": return
	if $Interface/Bag.visible: return
	if dialogue.visible:
		dialogue.hide()
		return
	for door: Dictionary in scene_data.get("exits", []):
		var area := Rect2(float(door.x), float(door.y), float(door.w), float(door.h))
		var destination := str(door.to)
		if area.grow(4.0).has_point(player.position) and regions.has(destination):
			load_region(destination, door.get("spawn", []), false)
			return
	for body: Node2D in objects.get_children():
		var entry: Dictionary = body.get_meta("entry")
		if not entry.has("dialogue") and entry.get("id") != "herbalist":
			continue
		if player.position.distance_to(body.position) <= 36.0:
			var speech: Variant = entry.get("dialogue", {})
			var data: Dictionary = speech if speech is Dictionary else {"text": str(speech)}
			var portrait := str(data.get("portrait", "library/herbalist-portrait/base.png"))
			$Interface/Dialogue/Row/Portrait.texture = texture_from_png(portrait)
			$Interface/Dialogue/Row/Lines/Speaker.text = dialogue_line(data, "name", "Herbalist")
			$Interface/Dialogue/Row/Lines/Text.text = dialogue_line(data, "text",
					"The pond reeds are ready. Follow the moss path past the workshop.")
			touring = false
			$Interface/Notice.hide()
			dialogue.show()
			return
	var closest: Node2D
	var best := 36.01
	for body: Node2D in objects.get_children():
		var entry: Dictionary = body.get_meta("entry")
		var distance := body.position.distance_to(player.position)
		if entry.get("growth", false) and distance < best:
			closest = body
			best = distance
	if closest:
		var plant: Dictionary = closest.get_meta("entry")
		var stage := int(crop_stages.get(plant.key, plant.stage))
		var stages: Array = plant.get("stageImages",[])
		var ripe := int(plant.get("ripeStage",stages.size()-2 if not stages.is_empty() else 3))
		begin_action(&"harvest" if stage==ripe else &"water", "se" if stage==ripe else "e",
				advance_crop.bind(closest, stage))
		return
	var fishing: Array = scene_data.get("fishing", [])
	if fishing.size() == 2 and player.position.distance_to(Vector2(float(fishing[0]), float(fishing[1]))) <= 43.0:
		begin_action(&"cast", "e", add_item.bind("brook-trout"))


func advance_crop(body: Node2D, stage: int) -> void:
	var data: Dictionary = body.get_meta("entry")
	var stages: Array = data.get("stageImages", [])
	var stage_count := stages.size() if not stages.is_empty() else 5
	var ripe := int(data.get("ripeStage",stage_count-2))
	if stage == ripe:
		add_item(data.get("harvest","saffron-threads"))
	crop_stages[data.key] = (stage + 1) % stage_count
	apply_body_art(body)
	if stage != ripe and not stages.is_empty():
		var after := int(crop_stages[data.key])
		var labels: Array = ["파종","새싹","성장","수확 가능","수확 후"] if is_korean() else ["Sown","Sprout","Growing","Ripe","Harvested"]
		notify_player(str(labels[after]) if stage_count==5 else "%s · %d/%d" % [item_name(data.id),after+1,stage_count])
	elif stage != ripe:
		notify_player(["구근", "새싹", "꽃봉오리", "개화", "수확 후"][crop_stages[data.key]]
				if is_korean() else ["Bulb", "Sprout", "Bud", "Bloom", "Spent"][crop_stages[data.key]])


func begin_action(name_key: StringName, heading: String, effect: Callable) -> void:
	var sprite := player.get_node("Artwork") as AnimatedSprite2D
	touring = false
	facing = heading
	player_moving = false
	player.velocity = Vector2.ZERO
	if not sprite.sprite_frames.has_animation(name_key):
		if effect.is_valid(): effect.call()
		set_actor_pose(player, facing, false, gait_phase)
		return
	action = name_key
	pending_effect = effect
	sprite.sprite_frames.set_animation_loop(name_key, false)
	update_equipment()
	sprite.play(name_key)
	sprite.set_frame_and_progress(0, 0.0)


func advance_action() -> void:
	var sprite := player.get_node("Artwork") as AnimatedSprite2D
	var contact := sprite.sprite_frames.get_frame_count(action) / 2
	if pending_effect.is_valid() and (sprite.frame >= contact or not sprite.is_playing()):
		pending_effect.call()
		pending_effect = Callable()
	if not sprite.is_playing():
		action = &""
		set_actor_pose(player, facing, false, gait_phase)
		update_equipment()


func update_equipment() -> void:
	if held_tool == null: return
	held_tool.visible = style == "A" and tool_index > 0 and action == &"" and not scene_data.has("playerAsset")
	if not held_tool.visible: return
	var id: String = TOOLS[tool_index]
	if not tool_data.has(id):
		var item := read_json("res://library/%s/asset.json" % id)
		tool_data[id] = item.get("equipped", {})
	var equip: Dictionary = tool_data[id]
	if equip.is_empty():
		held_tool.hide()
		return
	var sprite := player.get_node("Artwork") as AnimatedSprite2D
	var grip: Array = equip.grip
	var hand: Array = WALK_HAND[facing][sprite.frame] if player_moving else REST_HAND[facing]
	held_tool.texture = texture_from_png(equip.image)
	held_tool.flip_h = facing in ["s","sw","w","nw"]
	held_tool.show_behind_parent = facing in ["n","nw","ne"]
	var grip_x := held_tool.texture.get_width()-1-float(grip[0]) if held_tool.flip_h else float(grip[0])
	held_tool.position = Vector2(float(hand[0]),float(hand[1])) + sprite.offset
	held_tool.offset = -Vector2(grip_x,float(grip[1]))


func is_korean() -> bool:
	return TranslationServer.get_locale().begins_with("ko")


func item_name(id: String) -> String:
	var data := read_json("res://library/%s/asset.json" % id)
	return str(data.get("nameKo" if is_korean() else "nameEn", id.replace("-", " ").capitalize()))


func add_item(id: String) -> void:
	inventory[id] = int(inventory.get(id, 0)) + 1
	notify_player("%s ×%d" % [item_name(id), inventory[id]])


func notify_player(message: String) -> void:
	$Interface/Notice.text = message
	$Interface/Notice.visible = not dialogue.visible
	notice_seconds = 1.6


func toggle_bag() -> void:
	if style != "A" or regions.is_empty() or dialogue.visible or action != &"": return
	var bag := $Interface/Bag as PanelContainer
	bag.visible = not bag.visible
	if not bag.visible: return
	touring = false
	var items := $Interface/Bag/Items as VBoxContainer
	for node in items.get_children():
		items.remove_child(node)
		node.queue_free()
	var bag_title := Label.new()
	bag_title.text = "가방" if is_korean() else "Field bag"
	bag_title.add_theme_font_override("font", $Interface/Notice.get_theme_font("font"))
	bag_title.add_theme_font_size_override("font_size", 13)
	bag_title.add_theme_color_override("font_color", Color("#603722"))
	items.add_child(bag_title)
	for id: String in inventory:
		var row := HBoxContainer.new()
		items.add_child(row)
		var slot := TextureRect.new()
		slot.texture = texture_from_png("library/inventory-slot/base.png")
		slot.custom_minimum_size = Vector2(32, 32)
		slot.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
		row.add_child(slot)
		var icon := TextureRect.new()
		icon.texture = texture_from_png("library/%s/base.png" % id)
		icon.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
		icon.stretch_mode = TextureRect.STRETCH_KEEP_CENTERED
		icon.size = Vector2(32, 32)
		slot.add_child(icon)
		var line := Label.new()
		line.text = "%s  ×%d" % [item_name(id), inventory[id]]
		line.add_theme_font_override("font", $Interface/Notice.get_theme_font("font"))
		line.add_theme_font_size_override("font_size", 11)
		line.add_theme_color_override("font_color", Color("#332d22"))
		row.add_child(line)


func update_weather() -> void:
	var outside: bool = style == "A" and not region in ["workshop","underwater","cavern"] and not scene_data.get("indoors",false)
	var storm: bool = scene_data.get("weather") == "storm"
	$Light.color = Color(0.52, 0.64, 0.82) if (night or storm) and outside else Color.WHITE
	if (raining or storm) and outside and rain_frames.is_empty():
		var data := read_json("res://library/rain-shower/asset.json")
		for clip: Dictionary in data.get("animations", []):
			if clip.name == "front":
				rain_step_ms = maxi(1, int(clip.durationsMs[0]))
				for i in clip.frames.size():
					rain_frames.append(texture_from_png("world/weather/rain-%d.png" % i))
	$Interface/Rain.visible = (raining or storm) and outside and not rain_frames.is_empty()
	update_fireflies()


func dialogue_line(data: Dictionary, field: String, fallback: String) -> String:
	var language := TranslationServer.get_locale().get_slice("_", 0)
	var value: Variant = data.get(field, fallback)
	if value is Dictionary:
		return str(value.get(language, value.get("en", value.get("ko", ""))))
	if language != "ko":
		return str(data.get(field + "En", value))
	return str(value)


func update_camera() -> void:
	var half_view := Vector2(240, 128)
	var offset_data: Array = scene_data.get("cameraOffset", [0,-76] if region == "farm" else [0,0])
	var target: Vector2 = player.position + Vector2(float(offset_data[0]),float(offset_data[1]))
	camera.position = target.clamp(half_view, (map_size - half_view).max(half_view))


func _unhandled_key_input(event: InputEvent) -> void:
	if event is InputEventKey and event.pressed and not event.echo and not scene_data.is_empty():
		if action != &"": return
		match event.keycode:
			KEY_1: change_style(STYLES[0])
			KEY_2: change_style(STYLES[1])
			KEY_3: change_style(STYLES[2])
			KEY_E: interact()
			KEY_F: field_action()
			KEY_V: field_action(&"dive")
			KEY_G: field_action(&"guard")
			KEY_X: field_action(&"roll")
			KEY_PAGEUP, KEY_PAGEDOWN:
				if style == "A":
					var places := regions.keys()
					var next := (1 if event.keycode == KEY_PAGEDOWN else -1)
					load_region(places[posmod(places.find(region)+next, places.size())], [], false)
			KEY_ESCAPE:
				dialogue.hide()
				$Interface/Bag.hide()
			KEY_I: toggle_bag()
			KEY_Q:
				if style == "A" and not dialogue.visible and not $Interface/Bag.visible:
					tool_index = (tool_index+1) % TOOLS.size()
					update_equipment()
			KEY_N:
				night = not night
				update_weather()
			KEY_R:
				raining = not raining
				update_weather()
			KEY_SPACE:
				if tour.size() >= 2 and player and not dialogue.visible:
					touring = not touring
					if touring:
						resume_tour()


func resume_tour() -> void:
	rejoin.clear()
	rejoin_index = 0
	var nearest := INF
	for i in tour.size():
		var delta := tour[i] - player.position
		if delta.length() < nearest and not player.test_move(player.global_transform, delta):
			nearest = delta.length()
			tour_index = i
	if nearest < INF: return
	# Rejoin from behind scenery without moving a player through a wall.
	var graph := AStar2D.new()
	var points := PackedVector2Array([player.position])
	points.append_array(PackedVector2Array(tour))
	var limits := Rect2(Vector2(4, 4), map_size - Vector2(8, 5))
	for obj in objects.get_children() + barriers.get_children():
		if obj == player or not obj is StaticBody2D: continue
		for shape in obj.get_children():
			if shape is CollisionShape2D and shape.shape is RectangleShape2D:
				var box := Rect2(shape.global_position - shape.shape.size / 2, shape.shape.size)
				box = box.grow_individual(6, 2, 6, 6)
				for corner in [box.position, box.end, Vector2(box.position.x, box.end.y), Vector2(box.end.x, box.position.y)]:
					if limits.has_point(corner): points.append(corner)
	for i in points.size():
		graph.add_point(i, points[i])
		for j in i:
			if not player.test_move(Transform2D(0.0, points[j]), points[i] - points[j]):
				graph.connect_points(i, j)
	for i in tour.size():
		var path := graph.get_point_path(0, i + 1)
		if path.is_empty(): continue
		var distance := 0.0
		for p in range(1, path.size()):
			distance += path[p-1].distance_to(path[p])
		if distance < nearest:
			nearest = distance
			tour_index = i
			rejoin = path.slice(1)
	touring = nearest < INF


func show_effect(id: String, at: Vector2, lifetime := 0.75, alpha := 1.0) -> AnimatedSprite2D:
	var path := "res://library/%s/asset.json" % id
	if not effect_art.has(id):
		var record := read_json(path)
		var clips: Array = record.get("animations", [])
		if clips.is_empty(): return null
		var clip: Dictionary = clips[0]
		var seq := SpriteFrames.new()
		seq.set_animation_speed(&"default", 1000.0)
		seq.set_animation_loop(&"default", bool(clip.get("loop", false)))
		for i in clip.frames.size():
			var tex := texture_from_png(clip.frames[i])
			if tex: seq.add_frame(&"default", tex, maxf(1.0, float(clip.durationsMs[i])))
		effect_art[id] = {"seq":seq, "pivot":record.get("pivot",[0,0])}
	var data: Dictionary = effect_art[id]
	var sprite := AnimatedSprite2D.new()
	sprite.sprite_frames = data.seq
	sprite.centered = false
	sprite.offset = -Vector2(float(data.pivot[0]), float(data.pivot[1]))
	sprite.position = at.round()
	sprite.modulate.a = alpha
	sprite.set_meta("lifetime", lifetime)
	sprite.set_meta("effect_id", id)
	$Effects.add_child(sprite)
	sprite.play()
	return sprite


func build_firefly_habitat() -> void:
	if scene_data.get("indoors", false) or region not in ["farm", "forest", "orchard"]:
		return
	var habitats := ["tree", "river-willow", "hollow-stump", "saffron-crocus", "orchard-pear", "mandarin-tree"]
	var anchors: Array[Vector2] = []
	var glow := CanvasItemMaterial.new()
	glow.light_mode = CanvasItemMaterial.LIGHT_MODE_UNSHADED
	for obj: Dictionary in scene_data.objects:
		if obj.get("id", obj.kind) not in habitats:
			continue
		var anchor := Vector2(obj.x, obj.y)
		if anchors.any(func(other: Vector2) -> bool: return other.distance_to(anchor) < 88.0):
			continue
		anchors.append(anchor)
		for k in 3:
			var seed_value := (int(obj.x) * 31 + int(obj.y) * 17 + k * 53) % 997
			var origin := anchor + Vector2(seed_value % 63 - 31, -12 - (seed_value * 7) % 37)
			var insect := show_effect("firefly-glow", origin, -1.0)
			if insect:
				insect.pause()
				insect.material = glow
				fireflies.append({"sprite": insect, "origin": origin, "seed": seed_value})


func update_fireflies() -> void:
	var active: bool = night and not raining and scene_data.get("weather") != "storm" and style == "A"
	var t := atmosphere_ms / 1000.0
	for insect: Dictionary in fireflies:
		var sprite: AnimatedSprite2D = insect.sprite
		sprite.visible = active
		if not active: continue
		var s: int = insect.seed
		var p := s * 0.173
		var sweep_x := sin(t*(0.133+0.011*(s%7))+p*0.63)*(23+s%16)
		var sweep_y := sin(t*(0.176+0.013*(s%5))+p*1.71)*(8+s%11)
		var x := sweep_x + sin(t*(0.24+0.025*(s%7))+p)*(6+s%9) + 3.5*sin(t*0.79+p*1.9)
		var y := sweep_y + sin(t*(0.32+0.04*(s%5))+p*1.3)*(3+s%6) + 2.5*cos(t*0.67+p*0.8)
		sprite.position = (Vector2(insect.origin) + Vector2(x, y)).clamp(Vector2(12, 12), map_size-Vector2(12, 12)).round()
		var brightness := 0.5 + 0.5*sin(t*(0.72+0.07*(s%5))+p)
		sprite.modulate.a = 0.30 + 0.68*brightness*brightness
		set_clip_phase(sprite, atmosphere_ms*(0.74+0.061*(s%9)) + s*83)


func nearest_monster(radius: float, forward := false) -> Dictionary:
	var best := radius
	var chosen: Dictionary = {}
	var orientation := Vector2.from_angle(float(HEADINGS.find(facing))*PI/4.0)
	for agent: Dictionary in patrols:
		if not agent.data.get("enemy", false) or agent.hp <= 0: continue
		var delta: Vector2 = agent.body.position - player.position
		var distance := delta.length()
		if distance > best: continue
		if forward and distance > 10 and orientation.dot(delta.normalized()) < -0.2: continue
		best = distance
		chosen = agent
	return chosen


func strike_target() -> void:
	var direction := Vector2.from_angle(float(HEADINGS.find(facing))*PI/4.0)
	show_effect("sword-afterimage", player.position + direction*13.0 + Vector2(0,-16), .52)
	var agent := nearest_monster(54, true)
	if agent.is_empty(): return
	agent.hp -= 1
	agent.stun = .40
	agent.strike = 0.0
	agent.cooldown = .65
	show_effect("hammer-impact", agent.body.position+Vector2(0,-17), .45)
	if agent.hp <= 0:
		show_effect("vanishing-embers", agent.body.position, .85)
		agent.body.hide()
		shadow_by_body[agent.body].hide()
		for child in agent.body.get_children():
			if child is CollisionShape2D: child.set_deferred("disabled",true)
		notify_player("전투 종료" if is_korean() else "Encounter cleared")


func dive_contact() -> void:
	show_effect("swimming-wake", player.position + Vector2(0,-5), .76, .72)


func field_action(requested: StringName = &"") -> void:
	if style != "A" or not player or action != &"" or dialogue.visible or $Interface/Bag.visible: return
	var name_key := requested
	if name_key == &"":
		name_key = &"dive" if region == "underwater" else &"sword-attack"
	if name_key == &"dive" and region != "underwater": return
	var sprite := player.get_node("Artwork") as AnimatedSprite2D
	if name_key == &"sword-attack":
		var nearby := nearest_monster(54)
		if not nearby.is_empty():
			var toward: Vector2 = nearby.body.position-player.position
			if not toward.is_zero_approx(): facing = HEADINGS[posmod(roundi(toward.angle()*4/PI),8)]
		begin_action(name_key, facing, strike_target)
	elif sprite.sprite_frames.has_animation(name_key):
		var callback := Callable()
		if name_key == &"dive": callback = dive_contact
		begin_action(name_key, facing, callback)


func damage_player() -> void:
	if regain_delay > 0.0 or action in [&"guard",&"roll",&"dive"]: return
	vitality = maxi(0,vitality-1)
	regain_delay = 1.05
	field_flash = .32
	show_effect("hammer-impact",player.position+Vector2(0,-18),.35,.75)
	if vitality == 0:
		player.position = entry_point
		player.reset_physics_interpolation()
		shadow_by_body[player].position = entry_point
		vitality = 4
		show_effect("healing-wave",entry_point,.9)
		notify_player("입구에서 회복했습니다" if is_korean() else "Recovered at the entrance")
		action = &""
		pending_effect = Callable()
		set_actor_pose(player, facing, false, gait_phase)
	elif action == &"" and player.get_node("Artwork").sprite_frames.has_animation(&"hurt"):
		begin_action(&"hurt",facing,Callable())
	if vitality < 4:
		notify_player(("체력 " if is_korean() else "Health ") + str(vitality) + " / 4")
	update_vitals()


func update_vitals() -> void:
	var encounter := false
	for agent in patrols:
		if agent.data.get("enemy",false):
			encounter = true
			break
	$Interface/Vitals.set_meta("in_encounter",encounter)
	$Interface/Vitals.visible = encounter
	if not encounter: return
	var root_path := "res://library/vitality-mana/parts/"
	var ruby := $Interface/Vitals/Ruby as Sprite2D
	if ruby.texture == null:
		ruby.texture = texture_from_png(root_path+"gems.png")
		ruby.region_enabled = true
		var gems := ruby.texture.get_size()
		ruby.region_rect = Rect2(0,0,floorf(gems.x*.49),gems.y)
		$Interface/Vitals/Channel.texture = texture_from_png(root_path+"health-track.png")
		$Interface/Vitals/Health.texture = texture_from_png(root_path+"health-fill.png")
	var meter := $Interface/Vitals/Health as Sprite2D
	if meter.texture:
		var pixels := meter.texture.get_size()
		meter.region_rect = Rect2(0,0,roundf(pixels.x*float(vitality)/4.0),pixels.y)


func patrol_pose(agent: Dictionary, moving: bool, attack: bool) -> void:
	var body: Node2D = agent.body
	var art := body.get_node("Artwork") as AnimatedSprite2D
	if agent.data.has("animalMotion"):
		var m: Dictionary = agent.data.animalMotion
		var key := "strikeClip" if attack else "moveClip" if moving else "displayClip"
		var requested := StringName(str(agent.data.get(key,"")))
		var clip := requested if requested!=&"" and art.sprite_frames.has_animation(requested) else &"base"
		var canonical := str(m.get("facing","e"))
		art.flip_h = canonical!="front" and (("w" in str(agent.heading))!=(canonical=="w"))
		var pivot: Vector2 = art.get_meta("native_pivot")
		var tex := art.sprite_frames.get_frame_texture(clip,0)
		art.offset = Vector2(-(tex.get_width()-pivot.x) if art.flip_h else -pivot.x, -pivot.y-float(m.get("elevation",0)))
		if attack or (not moving and clip!=&"base"):
			if art.animation!=clip or (not attack and not art.is_playing()): art.play(clip)
		else:
			art.pause()
			art.animation=clip
			if moving:
				var total := 0.0
				for i in art.sprite_frames.get_frame_count(clip):
					total+=art.sprite_frames.get_frame_duration(clip,i)
				set_clip_phase(art, float(agent.phase)*total*1000.0/art.sprite_frames.get_animation_speed(clip))
			else:
				art.set_frame_and_progress(0,0)
		return
	var clip := StringName(str(agent.data.get("strikeClip" if attack else "moveClip" if moving else "displayClip","")))
	if clip != &"" and art.sprite_frames.has_animation(clip):
		art.flip_h = agent.heading in ["w","sw","nw"] if moving or attack else art.flip_h
		if art.animation != clip or (not art.is_playing() and not attack): art.play(clip)
	else:
		set_actor_pose(body, agent.heading, moving, agent.phase)

func track_location(agent: Dictionary) -> Vector2:
	var marks: Array = agent.data.animalMotion.trackDistances
	var points: Array = agent.data.patrol
	var j:=1
	while j<marks.size()-1 and float(marks[j])<float(agent.progress): j+=1
	var weight: float = (float(agent.progress)-float(marks[j-1]))/(float(marks[j])-float(marks[j-1]))
	var a := Vector2(float(points[j-1][0]),float(points[j-1][1]))
	var b := Vector2(float(points[j][0]),float(points[j][1]))
	return a.lerp(b,weight)

func move_field_animal(agent: Dictionary, delta: float) -> void:
	var m: Dictionary = agent.data.animalMotion
	var body: Node2D = agent.body
	var route: Array = agent.data.patrol
	var previous:=body.position
	var home_track:=track_location(agent)
	if previous.distance_to(home_track)>.15:
		# After a chase, walk back to the interrupted part of the track.
		body.position=previous.move_toward(home_track,float(m.speed)*delta)
	elif agent.wait>0.0:
		agent.wait=maxf(0, float(agent.wait)-delta)
		if agent.wait<.18:
			var next: Array=route[1] if agent.track_sign>0 else route[-2]
			agent.heading="w" if float(next[0])<body.position.x else "e"
		patrol_pose(agent,false,false)
		return
	else:
		var end:=float(m.trackDistances.back())
		var remaining:=end-float(agent.progress) if agent.track_sign>0 else float(agent.progress)
		var accel:=float(m.speed)*3.6
		agent.speed=float(m.speed) if m.loop else minf(float(m.speed),minf(float(agent.speed)+accel*delta,sqrt(2*accel*remaining)))
		var travel:=float(agent.speed)*delta if m.loop else minf(remaining,float(agent.speed)*delta)
		agent.progress+=float(agent.track_sign)*travel
		agent.progress=fposmod(float(agent.progress),end) if m.loop else clampf(float(agent.progress),0,end)
		body.position=track_location(agent)
		if not m.loop and travel>=remaining-.00001:
			agent.wait=m.pause
			agent.track_sign*=-1
			agent.speed=0.0
	var step:=body.position-previous
	if absf(step.x)>step.length()*.16:
		agent.heading="w" if step.x<0 else "e"
	agent.phase=fposmod(float(agent.phase)+step.length()/float(m.stride),1.0)
	if not m.loop and agent.wait>0.0:
		agent.phase=0.0
	shadow_by_body[body].position=body.position
	patrol_pose(agent,step.length_squared()>.00000001,false)


func advance_patrols(delta: float) -> void:
	if not player: return
	regain_delay = maxf(0.0,regain_delay-delta)
	field_flash = maxf(0.0,field_flash-delta)
	player.modulate = Color(1,.6,.55) if field_flash > 0.0 else Color.WHITE
	if dialogue.visible or $Interface/Bag.visible: return
	for agent: Dictionary in patrols:
		if agent.hp <= 0: continue
		var body: Node2D = agent.body
		var entry: Dictionary = agent.data
		var npc_shadow: Sprite2D = shadow_by_body[body]
		agent.cooldown = maxf(0.0,float(agent.cooldown)-delta)
		agent.stun = maxf(0.0,float(agent.stun)-delta)
		body.modulate = Color(1.0,.60,.54) if agent.stun > 0.0 else Color.WHITE
		if agent.stun > 0.0: continue
		var gap: Vector2 = player.position - body.position
		var enemy: bool = entry.get("enemy",false)
		var close := gap.length()
		if agent.strike > 0.0:
			agent.strike = maxf(0.0,float(agent.strike)-delta)
			if not agent.hit and agent.strike <= .28:
				agent.hit = true
				if close <= 35: damage_player()
			patrol_pose(agent,false,true)
			continue
		if enemy and close <= 31 and agent.cooldown <= 0:
			agent.strike = .6
			agent.hit = false
			agent.cooldown = 1.52
			agent.heading = HEADINGS[posmod(roundi(gap.angle()*4.0/PI),8)]
			patrol_pose(agent,false,true)
			var striking := body.get_node("Artwork") as AnimatedSprite2D
			striking.play(striking.animation)
			striking.set_frame_and_progress(0,0)
			continue
		var route: Array = entry.get("patrol",[])
		if route.size()<2: continue
		var home := Vector2(float(route[0][0]),float(route[0][1]))
		var chase := enemy and close < 63.0 and player.position.distance_to(home) <= 74.0
		if entry.has("animalMotion") and not chase:
			move_field_animal(agent,delta)
			continue
		if agent.wait > 0 and not chase:
			agent.wait -= delta
			patrol_pose(agent,false,false)
			continue
		var mark: Array = route[int(agent.target)]
		var target := Vector2(float(mark[0]),float(mark[1]))
		if chase:
			target = player.position - gap.normalized()*22.0
		var previous := body.position
		body.position = body.position.move_toward(target, (29.0 if chase else 15.0)*delta)
		var step := body.position-previous
		var moving := step.length_squared()>.0001
		if moving:
			agent.heading = HEADINGS[posmod(roundi(step.angle()*4.0/PI),8)]
			var stride:=float(entry.get("animalMotion",{}).get("stride",STRIDE))
			agent.phase = fposmod(float(agent.phase)+step.length()/stride,1.0)
			npc_shadow.position = body.position
		if not chase and body.position.distance_to(target)<.05:
			agent.target = (int(agent.target)+1)%route.size()
			agent.wait = .72
		patrol_pose(agent,moving,false)


func set_actor_pose(actor: Node2D, heading: String, moving: bool, phase: float) -> void:
	var sprite := actor.get_node("Artwork") as AnimatedSprite2D
	if actor == player and region == "underwater" and sprite.sprite_frames.has_animation(&"swim"):
		sprite.flip_h = "w" in heading
		if sprite.animation != &"swim" or not sprite.is_playing(): sprite.play(&"swim")
		return
	var walk := StringName("walk-" + heading)
	if actor == player and Input.is_physical_key_pressed(KEY_SHIFT) and sprite.sprite_frames.has_animation(StringName("run-"+heading)):
		walk = StringName("run-" + heading)
	var rest := StringName("face-" + heading)
	var idle := StringName("idle-" + heading)
	if moving and sprite.sprite_frames.has_animation(walk):
		sprite.pause()
		sprite.animation = walk
		var count := sprite.sprite_frames.get_frame_count(walk)
		sprite.set_frame_and_progress(mini(count - 1, floori(phase * count)), 0.0)
	elif sprite.sprite_frames.has_animation(idle):
		if sprite.animation != idle or not sprite.is_playing():
			sprite.play(idle)
	elif not sprite.sprite_frames.has_animation(rest) and sprite.sprite_frames.has_animation(&"idle"):
		if sprite.animation != &"idle" or not sprite.is_playing():
			sprite.play(&"idle")
	else:
		sprite.pause()
		sprite.animation = rest if sprite.sprite_frames.has_animation(rest) else &"base"
		sprite.set_frame_and_progress(0, 0.0)


func move_cat(delta: float) -> void:
	if cat == null or cat_route.size() < 2:
		return
	if cat_wait > 0.0:
		cat_wait = maxf(0.0, cat_wait - delta)
		cat_moving = false
		if cat_wait<.18:
			cat_facing="w" if cat_route[cat_target].x<cat.position.x else "e"
	else:
		var previous := cat.position
		var remaining:=previous.distance_to(cat_route[cat_target])
		cat_speed=minf(CAT_SPEED,minf(cat_speed+CAT_ACCELERATION*delta,sqrt(2.0*CAT_ACCELERATION*remaining)))
		cat.position = previous.move_toward(cat_route[cat_target], cat_speed * delta)
		var step := cat.position - previous
		cat_moving = step.length_squared() > 0.0001
		if cat_moving:
			cat_facing = "e" if step.x >= 0.0 else "w"
			cat_phase = fposmod(cat_phase + step.length() / CAT_STRIDE, 1.0)
		if cat.position.is_equal_approx(cat_route[cat_target]):
			if cat_target == 0 or cat_target == cat_route.size() - 1:
				cat_wait = CAT_PAUSE
				cat_speed=0.0
				if minf(cat_phase,1.0-cat_phase)<.005: cat_phase=0.0
				cat_step *= -1
			cat_target += cat_step
		shadow_by_body[cat].position = cat.position
	set_actor_pose(cat, cat_facing, cat_moving, cat_phase)


func move_herbalist(delta: float) -> void:
	if herbalist == null or player == null: return
	var delta_to_player := player.position - herbalist.position
	if dialogue.visible or delta_to_player.length() < 31.0:
		if not delta_to_player.is_zero_approx():
			herb_facing = HEADINGS[posmod(roundi(delta_to_player.angle() * 4.0 / PI), 8)]
		set_actor_pose(herbalist, herb_facing, false, herb_phase)
		return
	if herb_route.size() < 2: return
	if herb_wait > 0.0:
		herb_wait = maxf(0.0, herb_wait-delta)
		set_actor_pose(herbalist, herb_facing, false, herb_phase)
		return
	var previous := herbalist.position
	herbalist.velocity = ((herb_route[herb_target]-previous)/delta).limit_length(30.0)
	herbalist.move_and_slide()
	var step := herbalist.position-previous
	var moving := step.length_squared()>0.0001
	if moving:
		herb_facing = "e" if step.x>=0 else "w"
		herb_phase = fposmod(herb_phase + step.length()/STRIDE, 1.0)
		shadow_by_body[herbalist].position = herbalist.position
	if herbalist.position.distance_to(herb_route[herb_target])<0.05:
		if herb_target == 0 or herb_target == herb_route.size()-1:
			herb_wait = 1.8
			herb_step *= -1
		herb_target += herb_step
	set_actor_pose(herbalist, herb_facing, moving, herb_phase)


func _physics_process(delta: float) -> void:
	move_cat(delta)
	move_herbalist(delta)
	advance_patrols(delta)
	if player == null:
		return
	if action != &"":
		advance_action()
		return
	var arrows := Input.get_vector("ui_left", "ui_right", "ui_up", "ui_down")
	var keys := Vector2(
		int(Input.is_physical_key_pressed(KEY_D)) - int(Input.is_physical_key_pressed(KEY_A)),
		int(Input.is_physical_key_pressed(KEY_S)) - int(Input.is_physical_key_pressed(KEY_W))
	)
	var direction := (arrows + keys).clamp(Vector2(-1, -1), Vector2(1, 1)).limit_length(1.0)
	if dialogue.visible or $Interface/Bag.visible:
		direction = Vector2.ZERO
		touring = false
	if direction != Vector2.ZERO:
		touring = false
	elif touring:
		if rejoin_index < rejoin.size() and player.position.distance_to(rejoin[rejoin_index]) < 0.02:
			rejoin_index += 1
		if rejoin_index >= rejoin.size() and player.position.distance_to(tour[tour_index]) < 0.02:
			tour_index = (tour_index + 1) % tour.size()
		var target := rejoin[rejoin_index] if rejoin_index < rejoin.size() else tour[tour_index]
		direction = ((target - player.position) / (SPEED * delta)).limit_length(1.0)
	var previous := player.position
	player.velocity = direction * SPEED * (1.52 if Input.is_physical_key_pressed(KEY_SHIFT) and scene_data.has("playerAsset") else 1.0)
	player.move_and_slide()
	player.position = player.position.clamp(Vector2(4, 4), map_size - Vector2(4, 1))
	update_camera()
	shadow_by_body[player].position = player.position
	var movement := player.position - previous
	player_moving = movement.length() > 0.02 and direction != Vector2.ZERO
	if direction != Vector2.ZERO:
		var look := movement if player_moving else direction
		facing = HEADINGS[posmod(roundi(look.angle() * 4.0 / PI), 8)]
	if player_moving:
		gait_phase = fposmod(gait_phase + movement.length() / STRIDE, 1.0)
	set_actor_pose(player, facing, player_moving, gait_phase)
	update_equipment()
