// World units. Z points toward the camera. The two volume passes run
// once per formation, before any frame-dependent wind or camera movement.
export const field = `
precision highp float;
precision highp sampler3D;
in vec2 v_uv;
out vec4 pixel;
uniform sampler3D grain;
uniform sampler3D matter;
uniform sampler3D lit;
uniform float slice;
const vec3 box = vec3(3.4, 1.84, 1.76);
const vec3 sun = normalize(vec3(.81, .52, -.64));
vec3 warp(vec3 p) { return textureLod(grain, p / 64., 0.).rgb - .5; }
float noise(vec3 p) { return textureLod(grain, p / 64., 0.).a - .5; }
`;

export const form = `#version 300 es
${field}
float joinLobe(float d, vec3 p, vec3 c, vec3 radius) {
  float next = (length((p - c) / radius) - 1.) * min(radius.x, min(radius.y, radius.z));
  float overlap = max(.078 - abs(d - next), 0.);
  return min(d, next) - overlap * overlap / .312;
}

void main() {
  vec3 source = (vec3(v_uv, slice) - .5) * box;
  vec3 p = source + .194 * warp(source * 3.2);
  float d = 1.;
  // Broad rain base, rising cauliflower towers, and a detached streamer.
  d = joinLobe(d, p, vec3(-.09,-.34,.00), vec3(1.08,.16,.39));
  d = joinLobe(d, p, vec3(-.70,-.19,.10), vec3(.43,.31,.32));
  d = joinLobe(d, p, vec3(-.88,-.09,.01), vec3(.24,.26,.24));
  d = joinLobe(d, p, vec3(-1.13,-.31,.13), vec3(.27,.16,.25));
  d = joinLobe(d, p, vec3(-.42,-.06,-.15), vec3(.32,.39,.34));
  d = joinLobe(d, p, vec3(-.23,.27,.04), vec3(.322,.31,.36));
  d = joinLobe(d, p, vec3(-.24,.52,.01), vec3(.225,.23,.20));
  d = joinLobe(d, p, vec3(-.07,.39,.07), vec3(.25,.19,.22));
  d = joinLobe(d, p, vec3(.21,.37,-.08), vec3(.21,.23,.23));
  d = joinLobe(d, p, vec3(.28,-.124,.12), vec3(.3,.31,.32));
  d = joinLobe(d, p, vec3(.09,-.092,.37), vec3(.196,.189,.21));
  d = joinLobe(d, p, vec3(-.28,-.19,.26), vec3(.225,.19,.15));
  d = joinLobe(d, p, vec3(.58,-.10,-.01), vec3(.3,.36,.28));
  d = joinLobe(d, p, vec3(.62,.14,-.02), vec3(.235,.17,.205));
  d = joinLobe(d, p, vec3(.84,-.22,.06), vec3(.23,.24,.23));
  d = joinLobe(d, p, vec3(1.12,-.27,.01), vec3(.24,.15,.18));
  d = joinLobe(d, p, vec3(1.33,-.23,.05), vec3(.136,.076,.095));
  d = joinLobe(d, p, vec3(-.23,-.255,.43), vec3(.38,.16,.21));
  d = joinLobe(d, p, vec3(-.63,.29,.02), vec3(.169,.124,.076));
  d = joinLobe(d, p, vec3(.81,.22,.00), vec3(.089,.079,.056));
  // Erode in world space. Keep the density continuous through empty
  // gaps so the final ray pass can resolve thin, backlit curls.
  vec3 q = source + .116 * warp(p * 7.7);
  float edge = .238 * noise(q * 5.7) + .179 * noise(q * 11.5)
    + .098 * noise(q * 22.3) + .072 * noise(q * 44.) + .043 * noise(q * 84.);
  float mass = smoothstep(.008, .088, -d - edge);
  pixel = vec4(mass, 0., 0., 1.);
}
`;

export const illuminate = `#version 300 es
${field}
float mass(vec3 p) { return textureLod(matter, p, 0.).r; }
void main() {
  vec3 p = vec3(v_uv, slice);
  float density = mass(p);
  float direct = 0.;
  float ambient = 0.;
  float span = 0.;
  for (int i = 0; i < 16; i++) {
    float width = .012 + .0065 * float(i);
    float d = span + width * .5;
    direct += mass(p + sun * d / box) * width;
    ambient += mass(p + vec3(-.13, .96, .25) * d / box) * width;
    span += width;
  }
  pixel = vec4(density, exp(-direct * 13.), exp(-ambient * 7.), exp(-direct * 3.7));
}
`;

export const sky = `#version 300 es
${field}
uniform float aspect;
uniform float time;
uniform vec2 centre;
uniform float zoom;
uniform float horizon;
uniform float dusk;
uniform vec2 sunPosition;
uniform float sunPower;

// Sample a single absolute time. Temporal accumulation would make a
// frame depend on which worker rendered its predecessor.
vec3 sunlight(vec2 p, vec2 disc) {
  vec2 delta = (p - disc) * vec2(aspect, 1.);
  float r = length(delta);
  vec3 orange = mix(vec3(1., .50, .17), vec3(.33, .68, 1.), dusk);
  float halo = .48 * exp(-6.4 * r) + .99 * exp(-23. * r) + 1.3 * exp(-74. * r);
  return orange * (halo + 4.8 * sunPower * (1. - smoothstep(.015, .019, r)));
}

vec3 integrate(vec2 p, vec3 behind) {
  float phase = time * .137;
  float yaw = .26 * sin(phase * 1.16 - .7) + .11;
  mat2 orbit = mat2(cos(yaw), sin(yaw), -sin(yaw), cos(yaw));
  vec3 eye = vec3(0., -.22 + .085 * sin(phase * .54), 4.8);
  eye.xz = orbit * eye.xz;
  vec3 target = vec3(p, 0.);
  target.xz = orbit * target.xz;
  vec3 ray = normalize(target - eye);
  vec3 lo = (-.5 * box - eye) / ray;
  vec3 hi = (.5 * box - eye) / ray;
  vec3 begin = min(lo, hi), end = max(lo, hi);
  float near = max(begin.x, max(begin.y, begin.z));
  float far = min(end.x, min(end.y, end.z));
  if (near >= far) return behind;
  vec3 sum = vec3(0.);
  float trans = 1.;
  float stepSize = (far - near) / 96.;
  float mu = max(0., dot(ray, sun));
  vec3 warm = mix(vec3(1.55, .92, .46), vec3(.32, .54, 1.), dusk);
  vec3 shade = mix(vec3(.062, .059, .086), vec3(.009, .023, .046), dusk);
  for (int i = 0; i < 96; i++) {
    vec3 w = eye + ray * (near + (float(i) + .5) * stepSize);
    // Wind shear leaves the foot behind the crown. The extra octaves
    // travel through the medium, independently of the orbit of the eye.
    vec3 flow = vec3(-time * .17, -time * .117, time * .049);
    vec3 q = w + .072 * warp(w * 5.3 + flow) + .046 * warp(w * 15. + flow * 1.35)
      + .027 * warp(w * 37. + flow * 1.66) + .013 * warp(w * 72. + flow * 2.12);
    q.x -= .073 * sin(phase * .8 + w.y * 1.8);
    vec4 cell = textureLod(lit, .5 + q / box, 0.);
    if (cell.r < .003) continue;
    float erosion = noise(q * 55. + flow * 3.) + .6 * noise(q * 123. + flow * 4.2);
    float density = max(0., cell.r + erosion * .88 * sqrt(cell.r));
    float absorb = 1. - exp(-density * stepSize * 24.);
    float edge = pow(cell.g, 2.3);
    float silver = edge * (1. + 2.3 * mu * mu) + .42 * cell.g + .16 * cell.a;
    vec3 diffuse = shade * (.44 + .4 * (w.y + .55) + cell.b * 2.09);
    float scatter = smoothstep(-.64, .74, cell.r - textureLod(lit, .5 + (q + .032 * sun) / box, 0.).r);
    vec3 source = diffuse + warm * silver * (.34 + .92 * scatter - .26 * erosion);
    sum += trans * absorb * source;
    trans *= 1. - absorb;
    if (trans < .006) break;
  }
  return sum + trans * behind;
}

void main() {
  // This texture includes the whole sky well past the edges of the lens.
  // The water pass looks up a different part of it for every wave normal.
  vec2 uv = vec2(v_uv.x, 1. - v_uv.y);
  vec2 screen = vec2((uv.x - .5) * 1.28 + .5, uv.y * 1.22 + horizon - 1.22);
  float height = max(0., horizon - screen.y);
  vec3 zenith = mix(vec3(.025, .056, .128), vec3(.002, .009, .022), dusk);
  vec3 haze = mix(vec3(.81, .46, .255), vec3(.042, .176, .244), dusk);
  vec3 base = mix(zenith, haze, .86 * exp(-5.23 * height) + .14 * exp(-2.23 * height));
  vec2 disc = sunPosition.x < 0. ? vec2(.734 + .024 * sin(time * .061), horizon - .082) : sunPosition;
  base += sunlight(screen, disc);
  vec2 p = (screen - centre) * vec2(aspect, -1.) / zoom;
  vec3 c = integrate(p, base);
  // Compress the radiance before storing it in a portable RGBA8 target.
  pixel = vec4(sqrt(c / (c + 1.)), 1.);
}
`;
