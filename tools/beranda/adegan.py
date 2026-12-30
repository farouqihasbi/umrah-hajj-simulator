"""Penataan bersama: langit, lampu, kamera, setelan Cycles."""
import bpy, math
from mathutils import Vector
from dunia import N
sc = lambda: bpy.context.scene
def langit(elev, rot, kuat, matahari=1.0, malam=None, debu=1.5):
    w = bpy.data.worlds.new('langit'); sc().world = w; w.use_nodes = True; nt = w.node_tree; b = nt.nodes['Background']; q = N(nt)
    if malam:   # gradasi malam: (warna ufuk, warna puncak)
        n = q.new('ShaderNodeTexCoord'); z = q.sep(n.outputs['Generated'])[2]; q.link(q.ramp(z, [(0, malam[0]), (.12, tuple((a + 2 * c) / 3 for a, c in zip(*malam))), (.55, malam[1])]), b.inputs[0]); b.inputs[1].default_value = kuat; return w
    s = nt.nodes.new('ShaderNodeTexSky'); s.sky_type = 'MULTIPLE_SCATTERING'; s.sun_elevation = math.radians(elev); s.sun_rotation = math.radians(rot); s.sun_size = math.radians(1.2); s.sun_intensity = matahari; s.aerosol_density = debu; s.altitude = 300
    b.inputs[1].default_value = kuat; nt.links.new(s.outputs[0], b.inputs[0]); return w
def sorot(p, ke, watt, warna=(1, .93, .82), besar=3, sudut=80):
    l = bpy.data.lights.new('sorot', 'SPOT'); l.energy = watt; l.color = warna; l.shadow_soft_size = besar; l.spot_size = math.radians(sudut); l.spot_blend = .6; o = bpy.data.objects.new('sorot', l); sc().collection.objects.link(o); o.location = p; o.rotation_euler = (Vector(ke) - Vector(p)).to_track_quat('-Z', 'Y').to_euler(); return o
class Kamera:
    def __init__(s):
        s.o = bpy.data.objects.new('kamera', bpy.data.cameras.new('kamera')); sc().collection.objects.link(s.o); sc().camera = s.o; s.o.data.clip_start = .1; s.o.data.clip_end = 5000
    def __call__(s, p, ke, lensa=28, fokus=None, f=4):
        s.o.location = p; s.o.rotation_euler = (Vector(ke) - Vector(p)).to_track_quat('-Z', 'Y').to_euler(); s.o.data.lens = lensa; d = s.o.data.dof; d.use_dof = fokus is not None
        if fokus: d.focus_distance = fokus; d.aperture_fstop = f
def setel(w, h, spp=24, ev=0.0, pantul=4, suhu=6500):
    s = sc(); s.render.engine = 'CYCLES'; c = s.cycles; c.device = 'CPU'; c.samples = spp; c.use_adaptive_sampling = True; c.adaptive_threshold = .03; c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.max_bounces = pantul; c.diffuse_bounces = min(3, pantul); c.glossy_bounces = 2; c.transmission_bounces = 2; c.transparent_max_bounces = 12
    c.caustics_reflective = c.caustics_refractive = False; c.sample_clamp_indirect = 4; c.use_light_tree = True; s.render.use_persistent_data = True; s.render.resolution_x, s.render.resolution_y = w, h; s.render.resolution_percentage = 100
    v = s.view_settings; v.use_white_balance = suhu != 6500; v.white_balance_temperature = suhu
    s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'AgX - Medium High Contrast'; s.view_settings.exposure = ev; s.render.image_settings.file_format = 'JPEG'; s.render.image_settings.quality = 96
def potret(p): sc().render.filepath = p; bpy.ops.render.render(write_still=True)
