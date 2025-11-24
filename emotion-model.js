/**
 * Custom Emotion Detection Model - TensorFlow.js
 * This recreates your trained Keras model in the browser
 */

class CustomEmotionModel {
    constructor() {
        this.model = null;
        this.isLoaded = false;
        this.emotionLabels = ['angry', 'disgust', 'fear', 'happy', 'neutral', 'sad', 'surprise'];
    }

    /**
     * Build the CNN model architecture matching your trained model
     */
    async buildModel() {
        console.log('Building custom emotion model architecture...');
        
        const model = tf.sequential();
        
        // Input: 48x48 grayscale image
        model.add(tf.layers.inputLayer({inputShape: [48, 48, 1]}));
        
        // === Block 1: Conv64 -> BN -> Conv64 -> BN -> Pool -> Dropout ===
        model.add(tf.layers.conv2d({
            filters: 64,
            kernelSize: 3,
            padding: 'same',
            activation: 'relu',
            name: 'conv2d'
        }));
        model.add(tf.layers.batchNormalization({name: 'batch_normalization'}));
        
        model.add(tf.layers.conv2d({
            filters: 64,
            kernelSize: 3,
            padding: 'same',
            activation: 'relu',
            name: 'conv2d_1'
        }));
        model.add(tf.layers.batchNormalization({name: 'batch_normalization_1'}));
        
        model.add(tf.layers.maxPooling2d({poolSize: 2, strides: 2}));
        model.add(tf.layers.dropout({rate: 0.25}));
        
        // === Block 2: Conv128 -> BN -> Conv128 -> BN -> Pool -> Dropout ===
        model.add(tf.layers.conv2d({
            filters: 128,
            kernelSize: 3,
            padding: 'same',
            activation: 'relu',
            name: 'conv2d_2'
        }));
        model.add(tf.layers.batchNormalization({name: 'batch_normalization_2'}));
        
        model.add(tf.layers.conv2d({
            filters: 128,
            kernelSize: 3,
            padding: 'same',
            activation: 'relu',
            name: 'conv2d_3'
        }));
        model.add(tf.layers.batchNormalization({name: 'batch_normalization_3'}));
        
        model.add(tf.layers.maxPooling2d({poolSize: 2, strides: 2}));
        model.add(tf.layers.dropout({rate: 0.25}));
        
        // === Block 3: Conv256 -> BN -> Conv256 -> BN -> Pool -> Dropout ===
        model.add(tf.layers.conv2d({
            filters: 256,
            kernelSize: 3,
            padding: 'same',
            activation: 'relu',
            name: 'conv2d_4'
        }));
        model.add(tf.layers.batchNormalization({name: 'batch_normalization_4'}));
        
        model.add(tf.layers.conv2d({
            filters: 256,
            kernelSize: 3,
            padding: 'same',
            activation: 'relu',
            name: 'conv2d_5'
        }));
        model.add(tf.layers.batchNormalization({name: 'batch_normalization_5'}));
        
        model.add(tf.layers.maxPooling2d({poolSize: 2, strides: 2}));
        model.add(tf.layers.dropout({rate: 0.25}));
        
        // === Block 4: Conv512 -> BN -> Conv512 -> BN -> Pool -> Dropout ===
        model.add(tf.layers.conv2d({
            filters: 512,
            kernelSize: 3,
            padding: 'same',
            activation: 'relu',
            name: 'conv2d_6'
        }));
        model.add(tf.layers.batchNormalization({name: 'batch_normalization_6'}));
        
        model.add(tf.layers.conv2d({
            filters: 512,
            kernelSize: 3,
            padding: 'same',
            activation: 'relu',
            name: 'conv2d_7'
        }));
        model.add(tf.layers.batchNormalization({name: 'batch_normalization_7'}));
        
        model.add(tf.layers.maxPooling2d({poolSize: 2, strides: 2}));
        model.add(tf.layers.dropout({rate: 0.25}));
        
        // === Dense Layers ===
        model.add(tf.layers.flatten());
        
        model.add(tf.layers.dense({units: 512, activation: 'relu', name: 'dense'}));
        model.add(tf.layers.batchNormalization({name: 'batch_normalization_8'}));
        model.add(tf.layers.dropout({rate: 0.5}));
        
        model.add(tf.layers.dense({units: 256, activation: 'relu', name: 'dense_1'}));
        model.add(tf.layers.batchNormalization({name: 'batch_normalization_9'}));
        model.add(tf.layers.dropout({rate: 0.5}));
        
        // Output layer: 7 emotions
        model.add(tf.layers.dense({units: 7, activation: 'softmax', name: 'dense_2'}));
        
        this.model = model;
        console.log('✅ Model architecture built successfully');
        console.log('Total layers:', model.layers.length);
    }

    /**
     * Load trained weights from JSON files
     */
    async loadWeights() {
        console.log('Loading trained weights...');
        
        try {
            // Load layer information
            const layerInfoResponse = await fetch('models/tfjs_weights/layer_info.json');
            const layerInfo = await layerInfoResponse.json();
            
            console.log(`Found ${layerInfo.length} layers with weights`);
            
            // Load weights for each layer
            const weightLayers = [
                'conv2d', 'batch_normalization',
                'conv2d_1', 'batch_normalization_1',
                'conv2d_2', 'batch_normalization_2',
                'conv2d_3', 'batch_normalization_3',
                'conv2d_4', 'batch_normalization_4',
                'conv2d_5', 'batch_normalization_5',
                'conv2d_6', 'batch_normalization_6',
                'conv2d_7', 'batch_normalization_7',
                'dense', 'batch_normalization_8',
                'dense_1', 'batch_normalization_9',
                'dense_2'
            ];
            
            let loadedCount = 0;
            
            for (const layerName of weightLayers) {
                try {
                    const response = await fetch(`models/tfjs_weights/${layerName}.json`);
                    const layerData = await response.json();
                    
                    // Find the corresponding layer in the model
                    const layer = this.model.layers.find(l => l.name === layerName);
                    
                    if (layer) {
                        // Convert JSON weights to tensors
                        const weights = layerData.weights.map(w => {
                            return tf.tensor(w.data, w.shape);
                        });
                        
                        // Set weights
                        layer.setWeights(weights);
                        loadedCount++;
                        
                        console.log(`✅ Loaded weights for ${layerName}`);
                    } else {
                        console.warn(`⚠️ Layer ${layerName} not found in model`);
                    }
                } catch (error) {
                    console.error(`❌ Error loading ${layerName}:`, error);
                }
            }
            
            console.log(`✅ Successfully loaded weights for ${loadedCount}/${weightLayers.length} layers`);
            this.isLoaded = true;
            
        } catch (error) {
            console.error('Error loading weights:', error);
            throw error;
        }
    }

    /**
     * Initialize the model (build + load weights)
     */
    async initialize() {
        console.log('🚀 Initializing Custom Emotion Model...');
        
        try {
            await this.buildModel();
            await this.loadWeights();
            
            console.log('✅ Custom Emotion Model ready!');
            console.log(`Model can detect: ${this.emotionLabels.join(', ')}`);
            
            return true;
        } catch (error) {
            console.error('Failed to initialize model:', error);
            return false;
        }
    }

    /**
     * Preprocess image for prediction
     * @param {tf.Tensor3D} imageTensor - RGB image tensor [height, width, 3]
     * @returns {tf.Tensor4D} - Preprocessed grayscale tensor [1, 48, 48, 1]
     */
    preprocessImage(imageTensor) {
        return tf.tidy(() => {
            // Convert to grayscale
            const grayscale = imageTensor.mean(2, true);
            
            // Resize to 48x48
            const resized = tf.image.resizeBilinear(grayscale, [48, 48]);
            
            // Normalize to [0, 1]
            const normalized = resized.div(255.0);
            
            // Add batch dimension
            const batched = normalized.expandDims(0);
            
            return batched;
        });
    }

    /**
     * Predict emotion from image tensor
     * @param {tf.Tensor3D} imageTensor - RGB image [height, width, 3]
     * @returns {Object} - {emotion: string, confidence: number, probabilities: Object}
     */
    async predict(imageTensor) {
        if (!this.isLoaded) {
            throw new Error('Model not loaded. Call initialize() first.');
        }

        return tf.tidy(() => {
            // Preprocess image
            const preprocessed = this.preprocessImage(imageTensor);
            
            // Run prediction
            const predictions = this.model.predict(preprocessed);
            const probabilities = predictions.dataSync();
            
            // Find emotion with highest probability
            let maxProb = 0;
            let maxIndex = 0;
            
            for (let i = 0; i < probabilities.length; i++) {
                if (probabilities[i] > maxProb) {
                    maxProb = probabilities[i];
                    maxIndex = i;
                }
            }
            
            // Create probabilities object
            const probsObject = {};
            this.emotionLabels.forEach((label, i) => {
                probsObject[label] = probabilities[i];
            });
            
            return {
                emotion: this.emotionLabels[maxIndex],
                confidence: maxProb,
                probabilities: probsObject
            };
        });
    }

    /**
     * Predict from video element
     * @param {HTMLVideoElement} videoElement
     * @returns {Object} - Prediction result
     */
    async predictFromVideo(videoElement) {
        return tf.tidy(() => {
            // Capture frame from video
            const imageTensor = tf.browser.fromPixels(videoElement);
            
            // Predict
            return this.predict(imageTensor);
        });
    }
}

// Export for use in chat.js
window.CustomEmotionModel = CustomEmotionModel;
