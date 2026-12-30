#version 300 es
precision mediump float;
uniform sampler2D frameTexture;
uniform float clockSeconds;
uniform float intensity;
in vec2 texCoord;
out vec4 outColor;
void main() {
    vec2 offset = vec2(0.018 * sin(clockSeconds * 1.4 + texCoord.y * 6.283185),
                       0.022 * cos(clockSeconds * 1.1 + texCoord.x * 6.283185));
    vec4 light = texture(frameTexture, fract(texCoord + offset));
    outColor = vec4(light.rgb * vec3(0.48, 0.83, 0.78), light.a * intensity);
}

