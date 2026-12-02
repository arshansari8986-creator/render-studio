# render_range.py — RO Wala 3D full render, one chunk on a GitHub runner.
# Usage (inside blender): blender -b ro_3d_full_v2.blend --python render_range.py -- <engine> <start> <end> <outdir>
#   engine: EEVEE or CYCLES
#   EEVEE: 1080x1920, Eevee defaults. CYCLES: 1080x1920, CPU, 16 samples, denoise ON.
# Writes <outdir>/frame_%04d.png for frames start..end, prints sec/frame.
# The VSE voice strip is removed first: it points at an absolute local path
# that does not exist on the runner.
import bpy, sys, time, os

argv = sys.argv[sys.argv.index("--") + 1:]
engine, start, end, outdir = argv[0], int(argv[1]), int(argv[2]), argv[3]
os.makedirs(outdir, exist_ok=True)
bpy.ops.wm.open_mainfile(filepath=os.path.join(os.path.dirname(os.path.abspath(__file__)), "ro_3d_full_v2.blend"))
sc = bpy.context.scene
if sc.sequence_editor:
    bpy.context.scene.sequence_editor_clear()
sc.render.resolution_x = 1080
sc.render.resolution_y = 1920
sc.render.resolution_percentage = 100
sc.render.image_settings.file_format = 'PNG'
sc.render.image_settings.color_mode = 'RGB'
if engine == 'CYCLES':
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.samples = 16
    sc.cycles.use_denoising = True
else:
    sc.render.engine = 'BLENDER_EEVEE'
sc.render.filepath = os.path.join(outdir, "frame_####")
sc.frame_start = start
sc.frame_end = end
print("CHUNK engine=%s frames=%d..%d" % (engine, start, end))
t0 = time.time()
bpy.ops.render.render(animation=True)
dt = time.time() - t0
n = end - start + 1
print("CHUNK_DONE frames=%d wall=%.1fs sec_per_frame=%.1f" % (n, dt, dt / n))
missing = [f for f in range(start, end + 1) if not os.path.exists(os.path.join(outdir, "frame_%04d.png" % f))]
print("MISSING_FRAMES=%s" % (missing if missing else "none"))
assert not missing, "missing frames: %s" % missing[:10]
