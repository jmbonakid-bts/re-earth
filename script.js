document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const materials = document.querySelectorAll('.material-item');
    const cup = document.getElementById('cup');
    const layersContainer = document.getElementById('layers-container');
    const pourBtn = document.getElementById('pour-water-btn');
    const resetBtn = document.getElementById('reset-btn');
    const cupContainer = document.querySelector('.cup');
    
    // Output DOM
    const outputWater = document.querySelector('.output-water');
    const scoreValue = document.getElementById('score-value');
    const scoreMessage = document.getElementById('score-message');
    const scoreCircle = document.querySelector('.score-circle');

    // State
    const MAX_LAYERS = 3;
    let currentLayers = []; // From bottom to top
    let isPouring = false;

    // Drag and Drop Logic
    materials.forEach(material => {
        material.addEventListener('dragstart', (e) => {
            if (isPouring) {
                e.preventDefault();
                return;
            }
            e.dataTransfer.setData('text/plain', material.dataset.material);
            e.dataTransfer.effectAllowed = 'copy';
        });
    });

    cup.addEventListener('dragover', (e) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'copy';
        if (currentLayers.length < MAX_LAYERS && !isPouring) {
            cup.classList.add('drag-over');
        }
    });

    cup.addEventListener('dragleave', () => {
        cup.classList.remove('drag-over');
    });

    cup.addEventListener('drop', (e) => {
        e.preventDefault();
        cup.classList.remove('drag-over');

        if (currentLayers.length >= MAX_LAYERS || isPouring) return;

        const materialType = e.dataTransfer.getData('text/plain');
        if (materialType) {
            addLayer(materialType);
        }
    });

    function addLayer(type) {
        // Remove empty state message
        const emptyState = layersContainer.querySelector('.empty-state');
        if (emptyState) emptyState.remove();

        currentLayers.push(type);

        const layerEl = document.createElement('div');
        layerEl.className = `cup-layer layer-${type}`;
        
        // Capitalize name
        const textNode = document.createTextNode(type.charAt(0).toUpperCase() + type.slice(1));
        layerEl.appendChild(textNode);

        // Remove button
        const removeBtn = document.createElement('button');
        removeBtn.className = 'remove-layer-btn';
        removeBtn.innerHTML = '✕';
        removeBtn.onclick = () => {
            if (isPouring) return;
            const index = Array.from(layersContainer.children).indexOf(layerEl);
            currentLayers.splice(index, 1);
            layerEl.remove();
            checkEmptyState();
        };
        layerEl.appendChild(removeBtn);

        // Prepend so it stacks from bottom to top due to flex column-reverse
        // Wait, column-reverse means first child is at bottom.
        // So appending it puts it visually on top of the previous ones.
        layersContainer.appendChild(layerEl);
    }

    function checkEmptyState() {
        if (currentLayers.length === 0) {
            layersContainer.innerHTML = '<div class="empty-state">Drop materials here <br>(3 max)</div>';
        }
    }

    // Reset Logic
    resetBtn.addEventListener('click', () => {
        if (isPouring) return;
        currentLayers = [];
        checkEmptyState();
        
        // Reset water
        cupContainer.classList.remove('pour-active');
        outputWater.style.height = '0';
        outputWater.style.backgroundColor = 'var(--color-water)';
        
        // Reset Score
        scoreValue.textContent = '--';
        scoreMessage.textContent = 'Build a filter to see your score!';
        scoreCircle.className = 'score-circle';
        
        // Reset animation element
        const waterPour = document.getElementById('water-pour');
        waterPour.style.transform = 'translateY(0)';
        waterPour.style.transition = 'none';
        
        setTimeout(() => {
            waterPour.style.transition = 'transform 3s linear, background-color 2s ease';
            waterPour.className = 'water-pour';
        }, 50);
    });

    // Pouring & Scoring Logic
    pourBtn.addEventListener('click', () => {
        if (currentLayers.length === 0 || isPouring) return;
        
        isPouring = true;
        pourBtn.disabled = true;

        // Visual Water flow
        const waterPour = document.getElementById('water-pour');
        waterPour.className = 'water-pour'; // Reset classes
        waterPour.style.transform = 'translateY(500px)'; // Start dropping water

        // Calculate score
        const { score, finalColor, message } = calculateFilterResult(currentLayers);

        // Track water changing color based on layers 
        // We will just simplify it by setting the final water color halfway through
        setTimeout(() => {
            if(finalColor === 'muddy') {
                waterPour.classList.add('water-muddy');
            } else if (finalColor === 'clear') {
                waterPour.classList.add('water-clear');
            }
        }, 1500);

        // Finish pouring
        setTimeout(() => {
            isPouring = false;
            pourBtn.disabled = false;
            
            // Show output water filling up
            outputWater.style.height = '100%';
            
            if(finalColor === 'muddy') {
                outputWater.style.backgroundColor = 'rgba(139, 69, 19, 0.9)'; // Brown
            } else if (finalColor === 'clear') {
                outputWater.style.backgroundColor = 'rgba(0, 255, 255, 0.6)'; // Clear cyan
            } else {
                outputWater.style.backgroundColor = 'rgba(52, 152, 219, 0.8)'; // Default blueish
            }

            // Display Score
            animateScore(score);
            scoreMessage.textContent = message;

            scoreCircle.className = 'score-circle'; // reset
            if (score >= 80) scoreCircle.classList.add('score-excellent');
            else if (score >= 50) scoreCircle.classList.add('score-good');
            else scoreCircle.classList.add('score-poor');

        }, 3000); // 3s flow time
    });

    function calculateFilterResult(layers) {
        // layers: [bottom, middle, top]
        // Perfect logical order: Top = Rocks, Middle = Sand, Bottom = Grass
        let score = 100;
        let finalColor = 'default';
        let message = "Good job! The water is filtered.";

        // If soil is present anywhere, it makes water muddy
        if (layers.includes('soil')) {
            score -= 60; // Huge penalty for soil
            finalColor = 'muddy';
            message = "Oops! Soil introduces mud and dirt into the water. Never use soil as a filter layer!";
            
            return { Math: Math.max(0, score), finalColor, message }; // Return immediately because soil ruins it
        }

        // We want a length of exactly 3 for best results
        if (layers.length < 3) {
            score -= 20;
            message = "A deeper filter works better. Try using 3 layers!";
        }

        // Ideal structure tracking
        // [0] is bottom, [last] is top
        const topLayer = layers[layers.length - 1];
        const bottomLayer = layers[0];

        if (topLayer === 'rocks') {
            // Good: Rocks on top catch big debris
        } else {
            score -= 15;
            if (!message.includes('Soil')) {
                message = "The top layer should ideally catch big debris securely. Rocks are great for this!";
            }
        }

        if (bottomLayer === 'grass') {
            // Good: Grass at bottom holds fine sand out
        } else {
            score -= 15;
            if (bottomLayer === 'sand') {
                message = "Sand at the bottom might wash out! A plug like grass or cloth is better at the bottom.";
            }
        }

        if (layers.includes('sand') && !layers.includes('soil')) {
            finalColor = 'clear'; // Sand filters it clear if no soil
            if (score > 80) message = "Perfect scientific setup! The coarse rocks take large debris, sand filters fine particles, and grass holds it all together.";
        }

        // Prevent negative
        score = Math.max(0, score);

        return { score, finalColor, message };
    }

    function animateScore(targetScore) {
        let current = 0;
        const inc = targetScore / 30; // 30 frames
        const interval = setInterval(() => {
            current += inc;
            if (current >= targetScore) {
                current = targetScore;
                clearInterval(interval);
            }
            scoreValue.textContent = Math.round(current);
        }, 30); // ~900ms duration
    }
});
