# test_eevee.py — RO Wala 3D: Eevee vs Cycles timing + quality test on GitHub runner.
# Run by .github/workflows/ro-wala-3d-test.yml under xvfb-run.
# Renders 3 stills at 1080x1920 from ro_3d_full_v2.blend (same file as full render):
#   eevee_f90.png    (S02 machine close-up, Eevee)
#   cycles_f90.png   (same frame, Cycles 16 samples denoise ON)
#   eevee_f2000.png  (S34 drink close-up, Eevee)
# Prints EEVEE_SEC_PER_FRAME and CYCLES_SEC_PER_FRAME. Decide the full-render
# route from these numbers + by LOOKING at the two f90 stills side by side.
# Usage (inside blender): blender -b ro_3d_full_v2.blend --python test_eevee.py -- <outdir>
import bpy, sys, time, os

argv = sys.argv[sys.argv.index("--") + 1:]
OUT = argv[0]
os.makedirs(OUT, exist_ok=True)
bpy.ops.wm.open_mainfile(filepath=os.path.join(os.path.dirname(os.path.abspath(__file__)), "ro_3d_full_v2.blend"))
sc = bpy.context.scene
# VSE voice strip points at an absolute local path that does not exist on the
# runner — remove the sequencer so a missing sound can never block a render.
if sc.sequence_editor:
    bpy.context.scene.sequence_editor_clear()
sc.render.resolution_x = 1080
sc.render.resolution_y = 1920
sc.render.resolution_percentage = 100
sc.render.image_settings.file_format = 'PNG'
sc.render.image_settings.color_mode = 'RGB'

def render_one(engine, frame, name, samples=None, denoise=None):
    sc.render.engine = engine
    if engine == 'CYCLES':
        sc.cycles.device = 'CPU'
        sc.cycles.samples = samples
        sc.cycles.use_denoising = denoise
    sc.frame_set(frame)
    sc.render.filepath = os.path.join(OUT, name)
    t0 = time.time()
    bpy.ops.render.render(write_still=True)
    dt = time.time() - t0
    print("TEST_FRAME %s engine=%s frame=%d seconds=%.1f" % (name, engine, frame, dt))
    return dt

e1 = render_one('BLENDER_EEVEE', 90, "eevee_f90.png")
e2 = render_one('BLENDER_EEVEE', 2000, "eevee_f2000.png")
c1 = render_one('CYCLES', 90, "cycles_f90.png", samples=16, denoise=True)
print("EEVEE_SEC_PER_FRAME=%.1f" % ((e1 + e2) / 2.0))
print("CYCLES_SEC_PER_FRAME=%.1f" % c1)
print("TEST_DONE eevee_f90 eevee_f2000 cycles_f90 in %s" % OUT)
