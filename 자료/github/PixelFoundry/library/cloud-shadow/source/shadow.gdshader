shader_type canvas_item;
render_mode unshaded;
uniform vec4 shade : source_color = vec4(0.15, 0.20, 0.26, 1.0);
uniform float opacity : hint_range(0.0, 1.0) = 0.44;
uniform vec2 drift = vec2(0.012, 0.003);
void fragment() {
    vec2 uv = fract(UV - TIME * drift);
    float coverage = texture(TEXTURE, uv).a;
    COLOR = vec4(shade.rgb, coverage * opacity);
}
