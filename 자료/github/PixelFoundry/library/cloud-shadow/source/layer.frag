#version 300 es
precision mediump float;
uniform sampler2D frameTexture;
uniform float clockSeconds;
uniform float opacity;
in vec2 texCoord;
out vec4 outColor;
void main() {
    vec2 pos = fract(texCoord - vec2(0.012, 0.003) * clockSeconds);
    float coverage = texture(frameTexture, pos).a;
    outColor = vec4(0.15, 0.20, 0.26, coverage * opacity);
}

