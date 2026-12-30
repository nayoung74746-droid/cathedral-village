shader_type canvas_item;
render_mode unshaded, blend_add;
uniform vec4 water_light : source_color = vec4(0.48, 0.83, 0.78, 1.0);
uniform float intensity : hint_range(0.0, 1.0) = 0.45;
void fragment() {
    vec2 uv = fract(UV + vec2(0.018 * sin(TIME * 1.4 + UV.y * 6.283185),
                              0.022 * cos(TIME * 1.1 + UV.x * 6.283185)));
    vec4 cell = texture(TEXTURE, uv);
    COLOR = vec4(cell.rgb * water_light.rgb, cell.a * intensity);
}
