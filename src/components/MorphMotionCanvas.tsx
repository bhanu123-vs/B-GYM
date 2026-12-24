import React, { useEffect, useRef, useState } from 'react';

export interface MorphAnchor {
  /** Normalized [0..1, 0..1] landmark position inside Left half (Start pose) */
  a: [number, number];
  /** Normalized [0..1, 0..1] landmark position inside Right half (End pose) */
  b: [number, number];
  /** Optional curved arc offset at mid-motion (useful for curls / pushdowns) */
  arc?: [number, number];
  /** Optional influence weight multiplier (default 1) */
  weight?: number;
}

interface MorphMotionCanvasProps {
  imageSrc: string;
  alt: string;
  anchors: MorphAnchor[];
  /** 0 = Left half Start Pose, 1 = Right half End Pose */
  progress: number;
  /** Optional: render & animate only one half cleanly (avoids mirrored/artifact secondary halves) */
  singleHalf?: 'left' | 'right';
  className?: string;
}

const GRID_X = 32;
const GRID_Y = 36;

const VS_SOURCE = `#version 300 es
in vec2 a_pos;
in vec2 a_delta;
in vec2 a_arc;
in vec2 a_uv;

uniform float u_warpAmount;
uniform float u_arcAmount;

out vec2 v_uv;

void main() {
  vec2 p = a_pos + u_warpAmount * a_delta + u_arcAmount * a_arc;
  // Convert normalized [0..1] top-left coords to WebGL clip space [-1..1]
  vec2 clip = vec2(p.x * 2.0 - 1.0, 1.0 - p.y * 2.0);
  gl_Position = vec4(clip, 0.0, 1.0);
  v_uv = a_uv;
}
`;

const FS_SOURCE = `#version 300 es
precision highp float;

in vec2 v_uv;
uniform sampler2D u_tex;
uniform float u_alpha;

out vec4 outColor;

void main() {
  vec4 c = texture(u_tex, v_uv);
  outColor = vec4(c.rgb, u_alpha);
}
`;

function compileShader(gl: WebGL2RenderingContext, type: number, source: string): WebGLShader {
  const shader = gl.createShader(type);
  if (!shader) throw new Error('Failed to create shader');
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const info = gl.getShaderInfoLog(shader);
    gl.deleteShader(shader);
    throw new Error(`Shader compile error: ${info}`);
  }
  return shader;
}

interface GridGeometryBuffers {
  posArray: Float32Array;
  deltaAArray: Float32Array;
  deltaBArray: Float32Array;
  arcAArray: Float32Array;
  arcBArray: Float32Array;
  uvAArray: Float32Array;
  uvBArray: Float32Array;
  indices: Uint16Array;
}

function buildWarpedGrid(anchors: MorphAnchor[]): GridGeometryBuffers {
  const cols = GRID_X + 1;
  const rows = GRID_Y + 1;
  const count = cols * rows;

  const posArray = new Float32Array(count * 2);
  const deltaAArray = new Float32Array(count * 2);
  const deltaBArray = new Float32Array(count * 2);
  const arcAArray = new Float32Array(count * 2);
  const arcBArray = new Float32Array(count * 2);
  const uvAArray = new Float32Array(count * 2);
  const uvBArray = new Float32Array(count * 2);

  // Pin perimeter border points so canvas edges stay completely locked
  const pinnedBorder: MorphAnchor[] = [
    { a: [0, 0], b: [0, 0], weight: 1.5 },
    { a: [0.5, 0], b: [0.5, 0], weight: 1.5 },
    { a: [1, 0], b: [1, 0], weight: 1.5 },
    { a: [0, 0.5], b: [0, 0.5], weight: 1.5 },
    { a: [1, 0.5], b: [1, 0.5], weight: 1.5 },
    { a: [0, 1], b: [0, 1], weight: 1.5 },
    { a: [0.5, 1], b: [0.5, 1], weight: 1.5 },
    { a: [1, 1], b: [1, 1], weight: 1.5 },
  ];
  const allAnchors = [...anchors, ...pinnedBorder];

  let ptr = 0;
  for (let iy = 0; iy < rows; iy++) {
    const v = iy / GRID_Y;
    for (let ix = 0; ix < cols; ix++) {
      const u = ix / GRID_X;

      // Edge attenuation factor (0 right on perimeter, smooth ramp to 1 inside)
      const edgeFade =
        Math.min(1, u * 8) *
        Math.min(1, (1 - u) * 8) *
        Math.min(1, v * 8) *
        Math.min(1, (1 - v) * 8);

      // Compute forward displacement (at Pose A coords) and backward displacement (at Pose B coords)
      let sumWA = 0;
      let dxA = 0;
      let dyA = 0;
      let axA = 0;
      let ayA = 0;

      let sumWB = 0;
      let dxB = 0;
      let dyB = 0;
      let axB = 0;
      let ayB = 0;

      for (const anc of allAnchors) {
        const wMul = anc.weight ?? 1;

        const dAx = u - anc.a[0];
        const dAy = v - anc.a[1];
        const distSqA = dAx * dAx + dAy * dAy;
        const wA = wMul / Math.pow(distSqA + 0.0045, 1.55);
        sumWA += wA;
        dxA += wA * (anc.b[0] - anc.a[0]);
        dyA += wA * (anc.b[1] - anc.a[1]);
        if (anc.arc) {
          axA += wA * anc.arc[0];
          ayA += wA * anc.arc[1];
        }

        const dBx = u - anc.b[0];
        const dBy = v - anc.b[1];
        const distSqB = dBx * dBx + dBy * dBy;
        const wB = wMul / Math.pow(distSqB + 0.0045, 1.55);
        sumWB += wB;
        dxB += wB * (anc.a[0] - anc.b[0]);
        dyB += wB * (anc.a[1] - anc.b[1]);
        if (anc.arc) {
          axB += wB * anc.arc[0];
          ayB += wB * anc.arc[1];
        }
      }

      posArray[ptr] = u;
      posArray[ptr + 1] = v;

      deltaAArray[ptr] = sumWA > 0 ? (dxA / sumWA) * edgeFade : 0;
      deltaAArray[ptr + 1] = sumWA > 0 ? (dyA / sumWA) * edgeFade : 0;

      deltaBArray[ptr] = sumWB > 0 ? (dxB / sumWB) * edgeFade : 0;
      deltaBArray[ptr + 1] = sumWB > 0 ? (dyB / sumWB) * edgeFade : 0;

      arcAArray[ptr] = sumWA > 0 ? (axA / sumWA) * edgeFade : 0;
      arcAArray[ptr + 1] = sumWA > 0 ? (ayA / sumWA) * edgeFade : 0;

      arcBArray[ptr] = sumWB > 0 ? (axB / sumWB) * edgeFade : 0;
      arcBArray[ptr + 1] = sumWB > 0 ? (ayB / sumWB) * edgeFade : 0;

      // Sample cleanly inside Left [0..0.494] and Right [0.506..1.0] halves to skip any center seam
      uvAArray[ptr] = u * 0.494;
      uvAArray[ptr + 1] = v;
      uvBArray[ptr] = 0.506 + u * 0.494;
      uvBArray[ptr + 1] = v;

      ptr += 2;
    }
  }

  const indices = new Uint16Array(GRID_X * GRID_Y * 6);
  let iPtr = 0;
  for (let iy = 0; iy < GRID_Y; iy++) {
    for (let ix = 0; ix < GRID_X; ix++) {
      const a = iy * cols + ix;
      const b = a + 1;
      const c = (iy + 1) * cols + ix;
      const d = c + 1;
      indices[iPtr++] = a;
      indices[iPtr++] = b;
      indices[iPtr++] = d;
      indices[iPtr++] = a;
      indices[iPtr++] = d;
      indices[iPtr++] = c;
    }
  }

  return {
    posArray,
    deltaAArray,
    deltaBArray,
    arcAArray,
    arcBArray,
    uvAArray,
    uvBArray,
    indices,
  };
}

export const MorphMotionCanvas: React.FC<MorphMotionCanvasProps> = ({
  imageSrc,
  alt,
  anchors,
  progress,
  singleHalf,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [fallback, setFallback] = useState(false);
  const glFailedRef = useRef(false);

  const glStateRef = useRef<{
    gl: WebGL2RenderingContext;
    program: WebGLProgram;
    tex: WebGLTexture;
    vaoA: WebGLVertexArrayObject;
    vaoB: WebGLVertexArrayObject;
    indexCount: number;
    uWarpLoc: WebGLUniformLocation | null;
    uArcLoc: WebGLUniformLocation | null;
    uAlphaLoc: WebGLUniformLocation | null;
    texReady: boolean;
    singleHalf?: 'left' | 'right';
    draw: (p: number) => void;
  } | null>(null);

  const progressRef = useRef(progress);
  progressRef.current = progress;
  const singleHalfRef = useRef(singleHalf);
  singleHalfRef.current = singleHalf;

  // Initialize WebGL2 pipeline once
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const gl = canvas.getContext('webgl2', { alpha: false, antialias: true });
    if (!gl) {
      glFailedRef.current = true;
      setFallback(true);
      return;
    }

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      glFailedRef.current = true;
      setFallback(true);
    };
    canvas.addEventListener('webglcontextlost', handleContextLost);

    let program: WebGLProgram;
    try {
      const vs = compileShader(gl, gl.VERTEX_SHADER, VS_SOURCE);
      const fs = compileShader(gl, gl.FRAGMENT_SHADER, FS_SOURCE);
      program = gl.createProgram()!;
      gl.attachShader(program, vs);
      gl.attachShader(program, fs);
      gl.linkProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        throw new Error('Program link failed');
      }
    } catch {
      glFailedRef.current = true;
      setFallback(true);
      return () => {
        canvas.removeEventListener('webglcontextlost', handleContextLost);
      };
    }

    const tex = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

    const vaoA = gl.createVertexArray()!;
    const vaoB = gl.createVertexArray()!;

    const uWarpLoc = gl.getUniformLocation(program, 'u_warpAmount');
    const uArcLoc = gl.getUniformLocation(program, 'u_arcAmount');
    const uAlphaLoc = gl.getUniformLocation(program, 'u_alpha');

    const draw = (p: number) => {
      const st = glStateRef.current;
      if (!st || !st.texReady) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const targetW = Math.max(160, Math.round(canvas.clientWidth * dpr));
      const targetH = Math.max(180, Math.round(canvas.clientHeight * dpr));
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.useProgram(program);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

      const arcWeight = Math.sin(p * Math.PI);

      const activeSingle = singleHalfRef.current;

      // Pass A: Left Pose warped forward by p
      gl.bindVertexArray(activeSingle === 'right' ? vaoB : vaoA);
      gl.uniform1f(uWarpLoc, p);
      gl.uniform1f(uArcLoc, arcWeight);
      gl.uniform1f(uAlphaLoc, 1.0);
      gl.drawElements(gl.TRIANGLES, st.indexCount, gl.UNSIGNED_SHORT, 0);

      // Pass B: Right Pose warped backward by (1 - p), blended by alpha = p
      if (!activeSingle && p > 0.001) {
        gl.bindVertexArray(vaoB);
        gl.uniform1f(uWarpLoc, 1.0 - p);
        gl.uniform1f(uArcLoc, arcWeight);
        gl.uniform1f(uAlphaLoc, p);
        gl.drawElements(gl.TRIANGLES, st.indexCount, gl.UNSIGNED_SHORT, 0);
      }
      gl.bindVertexArray(null);
    };

    glStateRef.current = {
      gl,
      program,
      tex,
      vaoA,
      vaoB,
      indexCount: 0,
      uWarpLoc,
      uArcLoc,
      uAlphaLoc,
      texReady: false,
      draw,
    };

    const ro = new ResizeObserver(() => {
      glStateRef.current?.draw(progressRef.current);
    });
    ro.observe(canvas);

    return () => {
      ro.disconnect();
      canvas.removeEventListener('webglcontextlost', handleContextLost);
      gl.deleteVertexArray(vaoA);
      gl.deleteVertexArray(vaoB);
      gl.deleteTexture(tex);
      gl.deleteProgram(program);
      glStateRef.current = null;
    };
  }, []);

  // Upload new plate texture + rebuild warped mesh buffers whenever exercise plate changes
  useEffect(() => {
    if (!glFailedRef.current) {
      setFallback(false);
    }
    const st = glStateRef.current;
    if (!st) return;
    const { gl, program, tex, vaoA, vaoB } = st;

    st.texReady = false;
    st.singleHalf = singleHalf;
    const grid = buildWarpedGrid(anchors);
    st.indexCount = grid.indices.length;

    const bindAttrib = (vao: WebGLVertexArrayObject, name: string, data: Float32Array) => {
      gl.bindVertexArray(vao);
      const buf = gl.createBuffer()!;
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      const loc = gl.getAttribLocation(program, name);
      if (loc >= 0) {
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      }
      return buf;
    };

    const idxBuf = gl.createBuffer()!;
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuf);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, grid.indices, gl.STATIC_DRAW);

    const createdBufs: WebGLBuffer[] = [idxBuf];
    createdBufs.push(bindAttrib(vaoA, 'a_pos', grid.posArray));
    createdBufs.push(bindAttrib(vaoA, 'a_delta', grid.deltaAArray));
    createdBufs.push(bindAttrib(vaoA, 'a_arc', grid.arcAArray));
    createdBufs.push(bindAttrib(vaoA, 'a_uv', grid.uvAArray));
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuf);

    createdBufs.push(bindAttrib(vaoB, 'a_pos', grid.posArray));
    createdBufs.push(bindAttrib(vaoB, 'a_delta', grid.deltaBArray));
    createdBufs.push(bindAttrib(vaoB, 'a_arc', grid.arcBArray));
    createdBufs.push(bindAttrib(vaoB, 'a_uv', grid.uvBArray));
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuf);
    gl.bindVertexArray(null);

    let cancelled = false;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (cancelled || !glStateRef.current) return;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 0);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      glStateRef.current.texReady = true;
      glStateRef.current.draw(progressRef.current);
    };
    img.onerror = () => {
      if (!cancelled) setFallback(true);
    };
    img.src = imageSrc;

    return () => {
      cancelled = true;
      createdBufs.forEach((b) => gl.deleteBuffer(b));
    };
  }, [imageSrc, anchors, singleHalf]);

  // Redraw frame smoothly whenever animation progress updates
  useEffect(() => {
    glStateRef.current?.draw(progress);
  }, [progress]);

  if (fallback) {
    const showRight = singleHalf === 'right' || (!singleHalf && progress >= 0.5);
    return (
      <div className={`relative overflow-hidden ${className}`}>
        <img
          src={imageSrc}
          alt={alt}
          referrerPolicy="no-referrer"
          style={{ left: showRight ? '-102%' : '0%' }}
          className="absolute top-0 h-full w-[202%] max-w-none object-cover select-none pointer-events-none"
        />
      </div>
    );
  }

  return (
    <canvas
      ref={canvasRef}
      aria-label={alt}
      className={`block h-full w-full ${className}`}
    />
  );
};
