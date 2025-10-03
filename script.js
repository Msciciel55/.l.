import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// ========== EKRAN ŁADOWANIA ==========
const loadingScreen = document.getElementById('loading-screen');
const progressBar = document.getElementById('progress-bar');
const progressText = document.getElementById('progress-text');
const startOverlay = document.getElementById('start-overlay');

const loadingManager = new THREE.LoadingManager();

loadingManager.onProgress = (url, itemsLoaded, itemsTotal) => {
    const progress = (itemsLoaded / itemsTotal) * 100;
    progressBar.style.width = `${progress}%`;
    progressText.textContent = `${Math.round(progress)}%`;
};

const hideLoadingScreen = () => {
    loadingScreen.classList.add('hidden');
    // Usuń ekran ładowania z DOM po zakończeniu animacji, aby nie przeszkadzał
    setTimeout(() => {
        loadingScreen.style.display = 'none';
        
        // Pokaż nakładkę startową
        startOverlay.style.display = 'flex';
        // Wymuś reflow, aby animacja opacity zadziałała poprawnie
        void startOverlay.offsetHeight; 
        startOverlay.style.opacity = '1';
    }, 1000); // Czas musi pasować do transition w CSS
};

// Tworzymy dwie obietnice (Promise):
// 1. Zakończenie ładowania wszystkich zasobów przez LoadingManager
const resourcesLoaded = new Promise(resolve => {
    loadingManager.onLoad = resolve;
});

// 2. Upłynięcie co najmniej 5 sekund
const minTimePassed = new Promise(resolve => {
    setTimeout(resolve, 1000);
});

// Czekaj na spełnienie obu warunków, zanim ukryjesz ekran ładowania
Promise.all([resourcesLoaded, minTimePassed]).then(hideLoadingScreen);


// ========== KONFIGURACJA KARUZELI ==========
const modelsData = [
    { name: 'SLD_DEZERTER_M', path: 'models/1.glb', scale: 1 },
    { name: 'SLD_DEZERTER_H', path: 'models/2.glb', scale: 1 },
    { name: 'KM_BOOTLEG_HEAVY', path: 'models/3.glb', scale: 1 },
    { name: 'KM_BOOTLEG_TIGER', path: 'models/4.glb', scale: 1 },
    { name: 'KM_BOOTLEG_LEATHER_ARCHER', path: 'models/5.glb', scale: 1 },
    { name: 'KM_BOOTLEG_LEATHER_H', path: 'models/6.glb', scale: 1 },
    { name: 'KM_BOOTLEG_STD_LEATHER', path: 'models/7.glb', scale: 1 },
    { name: 'KM_BOOTLEG_STD_LEATHER_HEAVY', path: 'models/71.glb', scale: 1 },
    { name: 'KM_BOOTLEG_SOUTHARMOR', path: 'models/8.glb', scale: 1 },
    { name: 'KM_BOOTLEG_KNIGHT', path: 'models/9.glb', scale: 1 },
    { name: 'KM_BOOTELG_Q_JACKET', path: 'models/10.glb', scale: 1 },
    { name: 'KM_BOOTLEG_IRONSCALES', path: 'models/11.glb', scale: 1 },
    { name: 'KM_BOOTLEG_IRONSCALES_HEAVY', path: 'models/12.glb', scale: 1 },
    { name: 'G4_BOOTLEG_RICH_JACKET', path: 'models/13.glb', scale: 1 },
];
const circleRadius = 10;
const rotationSpeed = 0.01;

// ========== KONFIGURACJA SCENY CENTRALNEJ ==========
const animatedModelPath = 'models/dancer.glb';
const particleCount = 1024;
const equalizerRadius = 3;

// ===================================

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
const renderer = new THREE.WebGLRenderer({
    canvas: document.querySelector('#bg'),
    antialias: true,
});
const clock = new THREE.Clock();

renderer.setPixelRatio(window.devicePixelRatio);
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputEncoding = THREE.sRGBEncoding;

camera.position.set(0, 1, 12);

const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
scene.add(ambientLight);
const directionalLight = new THREE.DirectionalLight(0xffffff, 1);
directionalLight.position.set(5, 10, 7.5);
scene.add(directionalLight);

// --- 1. Sześcian z Wideo ---
const video = document.getElementById('video');
const videoTexture = new THREE.VideoTexture(video);
const videoCubeGeometry = new THREE.BoxGeometry(2, 2, 2);
const videoCubeMaterials = [];
for (let i = 0; i < 6; i++) {
    videoCubeMaterials.push(new THREE.MeshBasicMaterial({ map: videoTexture }));
}
const videoCube = new THREE.Mesh(videoCubeGeometry, videoCubeMaterials);
videoCube.position.y = 5;
scene.add(videoCube);

// --- 2. Animowany Model ---
// Przekazujemy loadingManager do GLTFLoader, aby śledził postęp
const loader = new GLTFLoader(loadingManager);
let dancingModelMixer;

loader.load(animatedModelPath, (gltf) => {
    const model = gltf.scene;
    model.position.y = -1;
    model.scale.set(1.5, 1.5, 1.5);
    scene.add(model);

    if (gltf.animations && gltf.animations.length) {
        dancingModelMixer = new THREE.AnimationMixer(model);
        const action = dancingModelMixer.clipAction(gltf.animations[0]);
        action.play();
    }
}, undefined, (error) => {
    console.error(`Błąd podczas ładowania animowanego modelu`, error);
});

// --- 3. Equalizer (Analizator Audio i Cząsteczki) ---
let analyser, audioDataArray;
const particleGeometry = new THREE.BufferGeometry();
const positions = new Float32Array(particleCount * 3);
const colors = new Float32Array(particleCount * 3); // Tablica na kolory

for (let i = 0; i < particleCount; i++) {
    const angle = (i / particleCount) * Math.PI * 2;
    positions[i * 3] = equalizerRadius * Math.cos(angle);
    positions[i * 3 + 1] = -1;
    positions[i * 3 + 2] = equalizerRadius * Math.sin(angle);

    colors[i * 3] = 1; // R
    colors[i * 3 + 1] = 1; // G
    colors[i * 3 + 2] = 1; // B
}
particleGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
particleGeometry.setAttribute('color', new THREE.BufferAttribute(colors, 3)); // Dodajemy atrybut koloru

const particleMaterial = new THREE.PointsMaterial({
    size: 0.05,
    transparent: true,
    opacity: 0.8,
    vertexColors: true // Używamy kolorów z geometrii
});
const equalizerParticles = new THREE.Points(particleGeometry, particleMaterial);
scene.add(equalizerParticles);

function setupAudio() {
    const audioContext = new (window.AudioContext || window.webkitAudioContext)();
    const audioSource = audioContext.createMediaElementSource(video);
    analyser = audioContext.createAnalyser();
    
    analyser.minDecibels = -90;
    analyser.maxDecibels = -20;
    
    audioSource.connect(analyser);
    analyser.connect(audioContext.destination);
    
    analyser.fftSize = 512;
    const bufferLength = analyser.frequencyBinCount;
    audioDataArray = new Uint8Array(bufferLength);
}

startOverlay.addEventListener('click', () => {
    startOverlay.style.opacity = '0';
    setTimeout(() => startOverlay.style.display = 'none', 500);
    
    video.play();
    setupAudio();
}, { once: true });

const modelsGroup = new THREE.Group();
scene.add(modelsGroup);
const angleStep = (Math.PI * 2) / modelsData.length;
const loadedModels = [];

modelsData.forEach((modelInfo, index) => {
    loader.load(modelInfo.path, (gltf) => {
        const model = gltf.scene;
        const angle = angleStep * index;
        const x = circleRadius * Math.sin(angle);
        const z = circleRadius * Math.cos(angle);
        model.position.set(x, 0, z);
        model.rotation.y = angle;
        if (modelInfo.scale) {
            model.scale.set(modelInfo.scale, modelInfo.scale, modelInfo.scale);
        }
        modelsGroup.add(model);
        loadedModels[index] = model;
    }, undefined, (error) => {
        console.error(`Błąd podczas ładowania modelu: ${modelInfo.name}`, error);
    });
});

const prevBtn = document.getElementById('prev-btn');
const nextBtn = document.getElementById('next-btn');
const modelNameEl = document.getElementById('model-name');
let currentIndex = 0;
let targetRotationY = 0;

function updateDisplayedText() {
    modelNameEl.classList.remove('show');
    setTimeout(() => {
        modelNameEl.innerText = modelsData[currentIndex].name;
        modelNameEl.classList.add('show');
    }, 500);
}

function resetModelRotation(index) {
    const modelToReset = loadedModels[index];
    if (modelToReset) {
        modelToReset.rotation.y = angleStep * index;
    }
}

nextBtn.addEventListener('click', () => {
    resetModelRotation(currentIndex);
    currentIndex = (currentIndex + 1) % modelsData.length;
    targetRotationY -= angleStep;
    updateDisplayedText();
});

prevBtn.addEventListener('click', () => {
    resetModelRotation(currentIndex);
    currentIndex = (currentIndex - 1 + modelsData.length) % modelsData.length;
    targetRotationY += angleStep;
    updateDisplayedText();
});

setTimeout(() => updateDisplayedText(), 1000);

window.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowRight') nextBtn.click();
    else if (event.key === 'ArrowLeft') prevBtn.click();
});

let isDragging = false;
let previousMouseX = 0;
renderer.domElement.addEventListener('mousedown', (event) => { isDragging = true; previousMouseX = event.clientX; });
renderer.domElement.addEventListener('mousemove', (event) => {
    if (!isDragging) return;
    const activeModel = loadedModels[currentIndex];
    if (!activeModel) return;
    const deltaX = event.clientX - previousMouseX;
    activeModel.rotation.y += deltaX * rotationSpeed;
    previousMouseX = event.clientX;
});
renderer.domElement.addEventListener('mouseup', () => { isDragging = false; });
renderer.domElement.addEventListener('mouseleave', () => { isDragging = false; });

function animate() {
    requestAnimationFrame(animate);
    const delta = clock.getDelta();

    modelsGroup.rotation.y += (targetRotationY - modelsGroup.rotation.y) * 0.05;
    videoCube.rotation.x += 0.001;
    videoCube.rotation.y += 0.002;

    if (dancingModelMixer) {
        dancingModelMixer.update(delta);
    }
    
    if (analyser && audioDataArray) {
        analyser.getByteFrequencyData(audioDataArray);
        const positions = equalizerParticles.geometry.attributes.position.array;
        const colors = equalizerParticles.geometry.attributes.color.array; // Pobieramy tablicę kolorów
        const color = new THREE.Color(); // Obiekt pomocniczy

        const frequencyRange = audioDataArray.length / 3.5;

        for (let i = 0; i < particleCount; i++) {
            const index = Math.floor((i / particleCount) * frequencyRange);
            const frequencyValue = audioDataArray[index];
            
            const yPos = -1 + (frequencyValue / 255) * 2;
            positions[i * 3 + 1] = yPos;

            const hue = (frequencyValue / 255) * 0.7;
            color.setHSL(hue, 1.0, 0.5);

            colors[i * 3] = color.r;
            colors[i * 3 + 1] = color.g;
            colors[i * 3 + 2] = color.b;
        }
        equalizerParticles.geometry.attributes.position.needsUpdate = true;
        equalizerParticles.geometry.attributes.color.needsUpdate = true; // Aktualizujemy kolory
    }
    
    renderer.render(scene, camera);
}
animate();

window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});