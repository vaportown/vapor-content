// Trace a single Vapor study at the pose supplied by the editor. Units
// are the same as the live relief. The camera looks down negative Z.
// Input is numeric only. Output is top-down, straight-alpha RGBA8.
#include <algorithm>
#include <array>
#include <atomic>
#include <cmath>
#include <cstdint>
#include <iostream>
#include <thread>
#include <vector>

namespace {
constexpr double tau = 6.283185307179586, orb = .131, epsilon = .00001;
constexpr int count = 8;
double sq(double x) { return x*x; }
double sat(double x) { return std::clamp(x, 0., 1.); }
double smooth(double x) { x = sat(x); return x*x*(3-2*x); }
double stroke(double x, double span, double feather) {
  return smooth(.5 + (span - std::abs(x))/feather);
}
double periodic(double x) { return x - std::floor(x + .5); }

struct V {
  double x, y, z;
  V operator+(V a) const { return {x+a.x,y+a.y,z+a.z}; }
  V operator-(V a) const { return {x-a.x,y-a.y,z-a.z}; }
  V operator*(double s) const { return {x*s,y*s,z*s}; }
  V operator*(V a) const { return {x*a.x,y*a.y,z*a.z}; }
};
double dot(V a, V b) { return a.x*b.x + a.y*b.y + a.z*b.z; }
V cross(V a, V b) { return {a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x}; }
V unit(V v) { return v * (1/std::sqrt(std::max(1e-16,dot(v,v)))); }
V mix(V a, V b, double v) { return a*(1-v) + b*v; }
V reflect(V d, V n) { return d - n*(2*dot(n,d)); }

constexpr V amber{1,.42,.109}, frost{.071,.77,.93}, pearl{1,.895,.69};
struct Ring {
  int divisions;
  double r, spin;
  V x,y,z;
  V local(V p) const { return {dot(p,x),dot(p,y),dot(p,z)}; }
};
struct Hit {
  double t = 1e6;
  int index = -1;
  bool face = false;
  double side = 0;
};

struct Instrument {
  std::array<Ring,count> rings{};
  double width{}, rim{}, time{}, close{};
  V key{};
  bool load() {
    if (!(std::cin >> time >> width >> rim) || !(time >= 0 && time < 86400 &&
        width > 0 && width < .1 && rim > 0 && rim < .1)) return false;
    for (Ring& b : rings) {
      double a, tilt;
      if (!(std::cin >> b.divisions >> b.r >> a >> tilt >> b.spin) ||
          b.divisions < 2 || b.divisions > 1000 || !(b.r > width && b.r < 1.04) ||
          !(std::abs(a) < 1e6 && std::abs(b.spin) < 1e6 && std::abs(tilt) < 1e6)) return false;
      b.x = {std::cos(a),std::sin(a),0};
      b.y = {-b.x.y*std::cos(tilt),b.x.x*std::cos(tilt),std::sin(tilt)};
      b.z = cross(b.x,b.y);
    }
    key = unit({-.79+.54*std::sin(time*.64-.9),.83,.63});
    return true;
  }

  // Test both flat faces and both cylindrical walls. The outer wall
  // presents its near root, the inner wall its far root. The same test
  // works for rays leaving a band toward the studio or another band.
  Hit trace(V origin, V ray) const {
    Hit h;
    double b = dot(origin,ray);
    double disc = b*b - dot(origin,origin) + orb*orb;
    if (disc >= 0) {
      double t = -b - std::sqrt(disc);
      if (t > epsilon) h = {t, count, false, 0};
    }
    for (int i = 0; i < count; ++i) {
      const auto& band = rings[i];
      V o = band.local(origin), d = band.local(ray);
      double a = d.x*d.x + d.y*d.y, m = o.x*d.x + o.y*d.y;
      double l = o.x*o.x + o.y*o.y, inner = sq(band.r-width), outer = sq(band.r+width);
      if (std::abs(d.z)>1e-9) {
        double side = d.z<0 ? 1 : -1;
        double t = (side*rim-o.z)/d.z;
        if (t>epsilon && t<h.t) {
          double r2 = sq(o.x+d.x*t) + sq(o.y+d.y*t);
          if (r2>=inner && r2<=outer) h = {t,i,true,side};
        }
      }
      if (a<1e-10) continue;
      for (double side : {1.,-1.}) {
        double delta = m*m - a*(l-(side>0 ? outer : inner));
        if (delta<0) continue;
        double t = (-m - side*std::sqrt(delta))/a;
        if (t>epsilon && t<h.t && std::abs(o.z+d.z*t)<=rim) h = {t,i,false,side};
      }
    }
    return h;
  }


  // A long north window, a warm travelling softbox, and a narrow
  // reflection from the workbench. Each part sees the same room.
  V studio(V p, V r, double blur) const {
    V q = p + r*2.65;
    double pane = stroke(q.y-1.92-.21*q.x,.43,blur+.16);
    double bar = stroke(q.x+.29*q.y-2.3*std::sin(.61*time-.8),.32,.12+blur);
    double kick = stroke(q.y-.49*q.x+1.61,.083,.08+blur);
    double horizon = stroke(r.z+.29*r.x+.11,.11,.05+blur*.42);
    double slash = stroke(q.x-.24*q.y+2.55,.22,.09+blur);
    double front = smooth((r.z+.25)*1.9);
    double reflection = sq(sat(dot(r,key)));
    V room{.005,.008,.011};
    room = room + V{.52,.77,1}*(.035*sat(r.y+.25) + pane*1.44 + 2.4*kick + horizon*.41);
    room = room + pearl*(bar*3.8*front + slash*4.9 + std::pow(reflection,14)*2.95);
    return room;
  }

  V globe(V p,V ray) const {
    V n = unit(p), q = rings[1].local(n);
    double lon = std::atan2(q.y,q.x) + rings[1].spin;
    double lat = std::asin(std::clamp(q.z,-1.,1.));
    double grid = std::max(stroke(periodic(lon*24/tau),.033,.058),
                           stroke(periodic(lat*24/tau),.033,.058));
    double ring = stroke(lat,.023,.022);
    double edge = sq(1-sat(-dot(ray,n)));
    V blue = mix({.001,.016,.044},{.009,.43,.57},sq(sat(.48+.49*n.y-.3*n.x)));
    V light = studio(p,reflect(ray,n),.08);
    V glass = blue*(.24+.88*grid) + frost*(.23*grid+edge*1.85) + light*(.031+.18*edge);
    glass = glass + frost*(1.2*std::pow(sat(dot(n,unit({.18,-.84,.49}))),18));
    return mix(glass,amber*(.36+2.1*std::abs(q.x)),ring);
  }

  V shade(const Hit& h, V eye, V ray) const {
    V p = eye + ray*h.t;
    if (h.index==count) return globe(p,ray);
    const Ring& b = rings[h.index];
    V q = b.local(p);
    V radial = unit(b.x*q.x + b.y*q.y), tangent = cross(b.z,radial);
    V across = h.face ? radial : b.z;
    V normal = (h.face ? b.z : radial)*h.side;
    double side = h.face ? (std::sqrt(q.x*q.x+q.y*q.y)-b.r)/width : q.z/rim;
    double angle = std::atan2(q.y,q.x)+b.spin;
    double divisions = angle*b.divisions/tau, pitch = b.r*tau/b.divisions/width;
    double x = periodic(divisions)*pitch;
    double edge = smooth((std::abs(side)-.71)/.29);
    double footprint = 1-.77*close;
    double lip = stroke(std::abs(side)-.625,.048,.057*footprint);
    double minor = stroke(periodic(8*divisions)*pitch/8,.046,.088*footprint);
    double major = stroke(x,.089,.083*footprint);
    double mark = h.face ? (major*smooth((side+.22)*7)+minor*smooth((side-.14)*11)) : minor;
    double cut = std::clamp(mark+lip,0.,1.);
    double lathe = std::sin(27*side+2.1*std::sin(5*tau*divisions));
    double polish = std::sin(93*side+.065*std::sin(91*angle));
    // A cabochon is centred on each major division. Its setting and
    // the fine cuts turn in band space, independent of the highlights.
    double bezel = std::sqrt(sq(x)+sq(side+.285));
    double seat = h.face ? stroke(bezel,.321,.092*footprint) : 0;
    double stone = h.face ? stroke(bezel,.206,.085*footprint) : 0;
    double border = h.face ? stroke(bezel-.325,.041,.077*footprint) : 0;
    double slope = .108*side + .022*lathe + .004*polish + .91*edge*(side<0?-1:1);
    V n = unit(normal + across*slope + (tangent*x+across*(side+.285))*(stone*3.25));
    V r = reflect(ray,n);
    double facing = sat(-dot(n,ray));
    double glancing = sq(1-facing);
    V alloy = (h.index%3==1) ? V{.22,.72,.83} : amber;
    V enamel = (h.index%3==1) ? V{.002,.066,.083} : V{.015,.024,.046};
    double open = 1;
    // Resolve actual inter-ring shadows and a single reflection. Keep
    // enough soft fill to read a band through a second, darker turn.
    V surface = p + normal*.00004;
    if (dot(normal,key)>0 && trace(surface,key).index>=0) open = .35;
    V incoming = studio(p,r,.19*(1-edge));
    auto bounce = trace(surface,r);
    if (bounce.index>=0) {
      V returnLight = bounce.index==count ? frost : bounce.index%3==1 ? V{.13,.43,.54} : amber;
      double near = .52/(1+3*bounce.t);
      incoming = mix(incoming,returnLight*(.062+.17*sat(r.y)),.39+near);
    }
    double flash = std::pow(sat(dot(r,key)),26);
    double lit = sat(dot(n,key));
    double depth = .137 + .863*smooth((p.z+.73)*.675);
    // Anisotropic streaks follow the circumferential polishing direction.
    V halfVector = unit(key-ray);
    double brush = std::exp(-32*sq(dot(halfVector,tangent))) * sat(.7+.3*p.z);
    double stripe = std::exp(-60*sq(dot(unit(V{.24,-.69,.72}-ray),tangent)));
    V metal = alloy*(incoming*(.24+edge*1.92) + pearl*(.016 + lit*.102 + flash*4.7));
    metal = metal + alloy*((.36+edge*3.1)*(brush+stripe*.69));
    double inner = smooth((.72-std::abs(side))*16);
    double weave = std::sin(52*side+3.9*std::sin(19*tau*divisions+side*3));
    V paint = enamel*(.27 + .142*lathe + 1.85*lit + 3.25*brush) + incoming*(.014+.046*glancing) + frost*(1.8*flash);
    paint = paint*(1+.16*close*weave+.09*close*polish);
    double inlay = (h.index%3==1 ? .99 : .47) * inner;
    // Give the bevel a narrow white reflection while retaining the
    // green-blue under the glaze when seen head on.
    double rake = std::exp(-sq((side-.07-.58*std::sin(1.84*time-1.2))/.205));
    paint = paint*(1-close*.81) + enamel*(.083+.5*rake)*close;
    paint = paint + V{.18,.65,.73}*(.097*rake*close*(1+.49*weave));
    V c = mix(metal,paint,inlay);
    c = mix(c,h.index%3==1 ? amber*(.31 + lit + brush*.86 + close*rake) : V{.004,.002,.001},cut);
    c = c*(depth*open) + alloy*(glancing*.033 + edge*.025 + lip*(.22+1.83*brush));
    c = c + pearl*((brush*brush+stripe*stripe)*edge*2.5);
    c = mix(c,{.004,.009,.014},seat);
    c = mix(c,amber*(.44+1.55*lit+2.5*stroke(bezel-.349,.011,.011)),border);
    V gem = h.index%2 ? frost : amber;
    double facets = std::cos(10*std::atan2(x,side+.285));
    double lens = std::exp(-128*(sq(x+.047)+sq(side+.222)));
    V light = gem*(.02+1.08*lit+.39*brush+.29*(1+facets)) + incoming*.19 + pearl*(flash*7+3.7*lens);
    double refraction = std::exp(-sq((x*.6+side+.29+.167*std::sin(2.1*time))/.067));
    light = light*(1-.76*close) + (gem+pearl*.14)*(.58*refraction*close);
    light = light*(1-.75*close*smooth((bezel-.13)/.086));
    return mix(c,light,stone);
  }
};

uint8_t display(double value) {
  double v = std::max(0.,value);
  return static_cast<uint8_t>(255*std::sqrt(v/(.61+v))+.5);
}

// Rotate the sample lattice to avoid aligning with a vertical engraving.
// Accumulate radiance over covered samples and keep coverage independent
// of luminance. Black enamel must stay opaque over a sheet of paper.
constexpr std::array<std::array<double,2>,8> samples{{
  {{.0625,.5625}},{{.1875,.1875}},{{.3125,.9375}},{{.4375,.4375}},
  {{.5625,.8125}},{{.6875,.0625}},{{.8125,.6875}},{{.9375,.3125}}
}};
} // namespace

int main() {
  int size, workers, macro;
  Instrument scene;
  if (!(std::cin >> size >> workers >> macro) || size<16 || size>1080 ||
      (macro!=0 && macro!=1) ||
      workers<1 || workers>16 || !scene.load()) return 2;
  int width = macro ? 16*size/9 : size;
  std::vector<uint8_t> pixels(width*size*4);
  // Follow one physical stone, then dolly away to show the instrument.
  // A square plate stays at the live camera for a direct comparison.
  const Ring& outer = scene.rings.back();
  double angle = 34*tau/outer.divisions - outer.spin;
  V stone = (outer.x*std::cos(angle)+outer.y*std::sin(angle))*(outer.r-.285*scene.width)
            + outer.z*scene.rim;
  double close = scene.close = macro ? 1-smooth((scene.time-.72)/3.87) : 0;
  V target = stone*(1-sq(1-close));
  V back = unit(mix({0,0,1},outer.z,.40*close));
  V right = unit(cross({0,1,0},back)), up = cross(back,right);
  double distance = 5*std::exp(-2.72*close);
  V eye = target + back*distance;
  // Pair a rotated subpixel lattice with a sunflower aperture. Rays
  // through different parts of the lens meet at the stone's plane.
  int exposures = close > 0 ? 24 : 8;
  std::array<V,24> lens{};
  double aperture = distance*.0105*close;
  for (int i=0; i<exposures; ++i) {
    double phi = i*2.3999632297, radius = aperture*std::sqrt((i+.5)/exposures);
    lens[i] = (right*std::cos(phi)+up*std::sin(phi))*radius;
  }
  double scale = 2.35 / (size*(1.06+.03*std::sin(scene.time*.18))) * (macro ? 1080./910. : 1.);
  std::atomic<int> next{0};
  auto paint = [&]() {
    for (;;) {
      int y = next.fetch_add(1);
      if (y>=size) break;
      for (int x=0;x<width;++x) {
        if (!close && sq((x+.5-width*.5)*scale)+sq((y+.5-size*.5)*scale)>1.09) continue;
        V light{};
        int hits = 0;
        // Stable pixel rotations break up rings of repeated bokeh
        // without any dependence on frame order or worker assignment.
        double phase = tau*periodic(x*.754877666+y*.569840291);
        double cosPhi = close ? std::cos(phase) : 1, sinPhi = close ? std::sin(phase) : 0;
        for (int i = 0; i < exposures; ++i) {
          auto s = samples[i%8];
          V offset = right*((x+s[0]-width*.5)*scale) + up*((size*.5-y-s[1])*scale);
          V point = lens[i]*cosPhi + cross(back,lens[i])*sinPhi;
          V ray = unit(offset - back*5 - point*(5/distance));
          V origin = eye + point;
          auto h = scene.trace(origin,ray);
          if (h.index<0) continue;
          light = light + scene.shade(h,origin,ray);
          hits++;
        }
        if (!hits) continue;
        auto p = pixels.data()+4*(y*width+x);
        p[0] = display(light.x/hits);
        p[1] = display(light.y/hits);
        p[2] = display(light.z/hits);
        p[3] = static_cast<uint8_t>(std::lround(255.*hits/exposures));
      }
    }
  };
  std::vector<std::thread> pool;
  for (int i=1;i<workers;i++) pool.emplace_back(paint);
  paint();
  for (auto& worker : pool) worker.join();
  std::cout.write(reinterpret_cast<const char*>(pixels.data()),pixels.size());
  return std::cout.flush() ? 0 : 3;
}
