// shaders.js

export const simulationVertexShader = `
varying vec2 vUv;
void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

export const simulationFragmentShader = `
uniform sampler2D textureA;
uniform vec2 mouse;
uniform vec2 resolution;
uniform float time;
uniform int frame;
varying vec2 vUv;

const float delta = 1.4;

void main() {
    vec2 uv = vUv;
    if (frame == 0) {
        gl_FragColor = vec4(0.0);
        return;
    }

    vec4 data = texture2D(textureA, uv);
    float pressure = data.x;
    float pVel = data.y;

    vec2 texelSize = 1.0 / resolution;
    float p_right = texture2D(textureA, uv + vec2(texelSize.x, 0.0)).x;
    float p_left = texture2D(textureA, uv + vec2(-texelSize.x, 0.0)).x;
    float p_up = texture2D(textureA, uv + vec2(0.0, texelSize.y)).x;
    float p_down = texture2D(textureA, uv + vec2(0.0, -texelSize.y)).x;

    if (uv.x <= texelSize.x) p_left = p_right;
    if (uv.x >= 1.0 - texelSize.x) p_right = p_left;
    if (uv.y <= texelSize.y) p_down = p_up;
    if (uv.y >= 1.0 - texelSize.y) p_up = p_down;

    pVel += delta * (-2.0 * pressure + p_right + p_left) / 4.0;
    pVel += delta * (-2.0 * pressure + p_up + p_down) / 4.0;
    pressure += delta * pVel;
    
    pVel -= 0.005 * delta * pressure;
    pVel *= 1.0 - 0.002 * delta;
    pressure *= 0.97; 

    vec2 mouseUV = mouse / resolution;
    if(mouse.x > 0.0) {
        float dist = distance(uv, mouseUV);
        float intensity = smoothstep(0.03, 0.0, dist); 
        pressure += 2.0 * intensity;
    }

    gl_FragColor = vec4(pressure, pVel, (p_right - p_left) / 2.0, (p_up - p_down) / 2.0);
}
`;

export const renderVertexShader = `
varying vec2 vUv;
void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

// --- UPDATED FRAGMENT SHADER (CUSTOM PALETTE) ---
export const renderFragmentShader = `
uniform sampler2D textureA; 
uniform sampler2D textureB; 
uniform float time;
uniform vec2 resolution;
varying vec2 vUv;

#define S smoothstep

vec4 Line(vec2 uv, float speed, float height, vec3 col) {
    // Standard Line Logic
    uv.y += S(1., 0., abs(uv.x)) * sin(time * speed + uv.x * height) * .2;
    return vec4(S(.06 * S(.2, .9, abs(uv.x)), 0., abs(uv.y) - .004) * col, 1.0) * S(1., .3, abs(uv.x));
}

void main() {
    vec4 data = texture2D(textureA, vUv);
    vec2 distortion = 0.3 * data.zw;
    vec2 distortedUv = vUv + distortion;

    vec4 textCol = texture2D(textureB, distortedUv);
    vec2 centerUV = (distortedUv - 0.5) * 2.0;
    
    // Define your Palette (Hex -> Normalized RGB)
    vec3 c1 = vec3(0.471, 0.0, 0.0);      // #780000 (Dark Red)
    vec3 c2 = vec3(0.757, 0.071, 0.122);  // #c1121f (Red)
    vec3 c3 = vec3(0.992, 0.941, 0.835);  // #fdf0d5 (Cream)
    vec3 c4 = vec3(0.0, 0.188, 0.286);    // #003049 (Dark Blue)
    vec3 c5 = vec3(0.4, 0.608, 0.733);    // #669bbc (Light Blue)

    vec3 bgLines = vec3(0.0);
    
    // Loop through 6 lines (0 to 5)
    for (float i = 0.0; i <= 5.0; i += 1.0) {
        float t = i / 5.0;
        
        // Assign specific color based on index i
        vec3 lineCol = c1;
        if (i > 0.5 && i < 1.5) lineCol = c2;       // i=1
        else if (i > 1.5 && i < 2.5) lineCol = c3;  // i=2
        else if (i > 2.5 && i < 3.5) lineCol = c4;  // i=3
        else if (i > 3.5 && i < 4.5) lineCol = c5;  // i=4
        else if (i > 4.5) lineCol = c1;             // i=5 (Cycle back to Dark Red)
        
        // Add line to background
        bgLines += Line(centerUV, 1.0 + t, 4.0 + t, lineCol).rgb;
    }

    vec3 baseColor = vec3(0.05, 0.05, 0.05); // Dark Gray/Black Background
    vec3 finalBg = baseColor + bgLines;

    vec3 normal = normalize(vec3(-data.z * 2.0, 0.5, -data.w * 2.0));
    vec3 lightDir = normalize(vec3(-3.0, 10.0, 3.0));
    float specular = pow(max(0.0, dot(normal, lightDir)), 60.0) * 1.5;

    vec3 finalColor = mix(finalBg, textCol.rgb, textCol.a);
    gl_FragColor = vec4(finalColor + specular, 1.0);
}
`;