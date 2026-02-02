import {
    simulationVertexShader,
    simulationFragmentShader,
    renderVertexShader,
    renderFragmentShader,
} from "./shaders.js";

document.addEventListener("DOMContentLoaded", () => {
    document.fonts.ready.then(() => {
        initThreeJS();
    });
});

function initThreeJS() {
    const container = document.getElementById('hero-container');
    const scene = new THREE.Scene();
    const simScene = new THREE.Scene();

    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    camera.position.z = 1;

    const renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        preserveDrawingBuffer: true,
    });

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    container.appendChild(renderer.domElement);

    const mouse = new THREE.Vector2();
    let frame = 0;
    const width = window.innerWidth * window.devicePixelRatio;
    const height = window.innerHeight * window.devicePixelRatio;

    const options = {
        format: THREE.RGBAFormat,
        type: THREE.FloatType,
        minFilter: THREE.LinearFilter,
        magFilter: THREE.LinearFilter,
        stencilBuffer: false,
        depthBuffer: false,
    };

    let rtA = new THREE.WebGLRenderTarget(width, height, options);
    let rtB = new THREE.WebGLRenderTarget(width, height, options);

    const simMaterial = new THREE.ShaderMaterial({
        uniforms: {
            textureA: { value: null },
            mouse: { value: mouse },
            resolution: { value: new THREE.Vector2(width, height) },
            time: { value: 0 },
            frame: { value: 0 },
        },
        vertexShader: simulationVertexShader,
        fragmentShader: simulationFragmentShader,
    });

    // --- IMPORTANT: RENDER MATERIAL SETUP ---
    // Make sure uniforms are correct here
    const renderMaterial = new THREE.ShaderMaterial({
        uniforms: {
            textureA: { value: null },
            textureB: { value: null },
            time: { value: 0 }, // Must be here
            resolution: { value: new THREE.Vector2(width, height) } // Must be here
        },
        vertexShader: renderVertexShader,
        fragmentShader: renderFragmentShader,
        transparent: true,
    });

    const plane = new THREE.PlaneGeometry(2, 2);
    const simMesh = new THREE.Mesh(plane, simMaterial);
    const renderMesh = new THREE.Mesh(plane, renderMaterial);

    simScene.add(simMesh);
    scene.add(renderMesh);

    // ... existing imports ...
    // ... existing initThreeJS() ...

    // --- TEXTURE SETUP ---
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');

    const drawText = (w, h) => {
        ctx.clearRect(0, 0, w, h);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        // English
        const fontSize = Math.round(180 * window.devicePixelRatio);
        ctx.font = `normal ${fontSize}px "Drowner", serif`;
        ctx.fillStyle = '#fdf0d5';
        if (ctx.letterSpacing !== undefined) ctx.letterSpacing = "15px";

        // UPDATED: Changed from minus (-) to plus (+) to move it DOWN
        const englishY = (h / 2) + (265 * window.devicePixelRatio);
        ctx.fillText('Haleema Imran', w / 2, englishY);

        // Arabic
        const arabicSize = Math.round(115 * window.devicePixelRatio);
        if (ctx.letterSpacing !== undefined) ctx.letterSpacing = "0px";
        ctx.font = `500 ${arabicSize}px "zain mob-long500", sans-serif`;
        ctx.fillStyle = '#c1121f';

        const offsetX = -240 * window.devicePixelRatio;
        const overlapY = 40 * window.devicePixelRatio;

        // This naturally moves down because it relies on 'englishY'
        ctx.fillText('حليمة عمران', (w / 2) - offsetX, englishY + (fontSize * 0.6) - overlapY);
    };

    drawText(width, height);

    // ... rest of the file remains the same ...

    // ... (Place this at the bottom of your script.js, inside the DOMContentLoaded block)

    // --- COUNTING ANIMATION LOGIC ---
    const observerOptions = { threshold: 0.5 }; // Trigger when 50% visible

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const counters = entry.target.querySelectorAll('.counter');

                counters.forEach(counter => {
                    const target = +counter.getAttribute('data-target');
                    const duration = 2000; // Animation lasts 2 seconds
                    const startTime = performance.now();

                    const updateCount = (currentTime) => {
                        const elapsed = currentTime - startTime;
                        const progress = Math.min(elapsed / duration, 1); // 0 to 1

                        // Easing function for smooth stop (easeOutQuad)
                        const ease = 1 - (1 - progress) * (1 - progress);

                        // Calculate current number
                        const currentNum = Math.floor(ease * target);
                        counter.innerText = currentNum;

                        if (progress < 1) {
                            requestAnimationFrame(updateCount);
                        } else {
                            counter.innerText = target; // Ensure it ends exactly on target
                        }
                    };

                    requestAnimationFrame(updateCount);
                });

                // Stop watching once animation starts (runs only once)
                observer.unobserve(entry.target);
            }
        });
    }, observerOptions);

    const statsBlock = document.querySelector('.stats-block');
    if (statsBlock) {
        observer.observe(statsBlock);
    }

    // ... existing code ...

    // --- TEXT REVEAL ANIMATION ---
    // 1. Split the text into lines
    const text = new SplitType('.text-block p', { types: 'lines' });

    // 2. Wrap each line in a mask div (to create the "slide up from hidden" effect)
    text.lines.forEach(line => {
        const wrapper = document.createElement('div');
        wrapper.classList.add('line-mask');
        line.parentNode.insertBefore(wrapper, line);
        wrapper.appendChild(line);
    });

    // 3. Animate
    gsap.registerPlugin(ScrollTrigger);

    const tl = gsap.timeline({
        scrollTrigger: {
            trigger: '.text-block',
            start: 'top 80%', // Animation starts when top of text hits 80% of screen
            end: 'bottom 20%', // Ends when bottom hits 20%
            scrub: 1, // Smooth scrubbing (1 second catch-up)
            // markers: true // Uncomment to debug start/end points
        }
    });

    tl.from(text.lines, {
        yPercent: 100, // Move text down 100% of its height
        opacity: 0,
        stagger: 0.05, // Slight delay between lines
        duration: 1,
        ease: 'power4.out'
    });

    // Optional: Refresh ScrollTrigger on resize to fix line breaks
    window.addEventListener('resize', () => {
        text.split(); // Re-split text for new width
        ScrollTrigger.refresh();
    });

// ... end of your script ...



    const textTexture = new THREE.CanvasTexture(canvas);
    textTexture.minFilter = THREE.LinearFilter;
    textTexture.magFilter = THREE.LinearFilter;
    textTexture.format = THREE.RGBAFormat;

    window.addEventListener("resize", () => {
        const newWidth = window.innerWidth * window.devicePixelRatio;
        const newHeight = window.innerHeight * window.devicePixelRatio;

        renderer.setSize(window.innerWidth, window.innerHeight);
        rtA.setSize(newWidth, newHeight);
        rtB.setSize(newWidth, newHeight);

        // Update Resolution Uniforms
        simMaterial.uniforms.resolution.value.set(newWidth, newHeight);
        renderMaterial.uniforms.resolution.value.set(newWidth, newHeight);

        canvas.width = newWidth;
        canvas.height = newHeight;
        drawText(newWidth, newHeight);
        textTexture.needsUpdate = true;
    });

    renderer.domElement.addEventListener("mousemove", (e) => {
        mouse.x = e.clientX * window.devicePixelRatio;
        mouse.y = (window.innerHeight - e.clientY) * window.devicePixelRatio;
    });

    renderer.domElement.addEventListener("mouseleave", () => {
        mouse.set(0, 0);
    });

    const animate = () => {
        const t = performance.now() / 1000;

        simMaterial.uniforms.frame.value = frame++;
        simMaterial.uniforms.time.value = t;

        // --- CRITICAL: Update time for the lines to move ---
        renderMaterial.uniforms.time.value = t;

        simMaterial.uniforms.textureA.value = rtA.texture;
        renderer.setRenderTarget(rtB);
        renderer.render(simScene, camera);

        renderer.setRenderTarget(null);
        renderMaterial.uniforms.textureA.value = rtB.texture;
        renderMaterial.uniforms.textureB.value = textTexture;
        renderer.render(scene, camera);

        const temp = rtA;
        rtA = rtB;
        rtB = temp;

        requestAnimationFrame(animate);
    };
    animate();
}