// Application Logic
const recordBtn = document.getElementById('record-btn');
const generateBtn = document.getElementById('generate-btn');
const statusBadge = document.getElementById('status-badge');
const statusText = document.getElementById('status-text');
const transcriptOutput = document.getElementById('transcript-output');
const recordOutput = document.getElementById('clinical-record-output');
const recordingIndicator = document.getElementById('recording-indicator');

// Settings Modal Elements
const settingsModal = document.getElementById('settings-modal');
const settingsLink = document.getElementById('settings-link');
const closeModalBtn = document.getElementById('close-modal-btn');
const saveApiKeyBtn = document.getElementById('save-api-key-btn');
const apiKeyInput = document.getElementById('api-key-input');

let isRecording = false;
let recognition = null;
let fullTranscript = "";

// Initialize Web Speech API
if ('webkitSpeechRecognition' in window) {
    recognition = new webkitSpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'es-ES';

    recognition.onstart = () => {
        isRecording = true;
        updateUIState(true);
    };

    recognition.onend = () => {
        isRecording = false;
        updateUIState(false);
    };

    recognition.onresult = (event) => {
        let interimTranscript = '';
        let finalTranscript = '';

        for (let i = event.resultIndex; i < event.results.length; ++i) {
            if (event.results[i].isFinal) {
                finalTranscript += event.results[i][0].transcript;
                fullTranscript += event.results[i][0].transcript + " ";
            } else {
                interimTranscript += event.results[i][0].transcript;
            }
        }

        // Render transcript
        const currentHtml = `<p>${fullTranscript}<span style="color: #94a3b8">${interimTranscript}</span></p>`;
        transcriptOutput.innerHTML = currentHtml;
        transcriptOutput.scrollTop = transcriptOutput.scrollHeight;

        // Enable generate button if we have content
        if (fullTranscript.length > 2) {
            generateBtn.disabled = false;
        }
    };

    recognition.onerror = (event) => {
        console.error("Speech recognition error", event.error);
        statusText.textContent = "Error: " + event.error;
    };

} else {
    alert("Tu navegador no soporta Web Speech API. Por favor usa Chrome o Safari.");
    recordBtn.disabled = true;
}

// Event Listeners
recordBtn.addEventListener('click', toggleRecording);
generateBtn.addEventListener('click', generateClinicalRecord);

// Modal Event Listeners
settingsLink.addEventListener('click', (e) => {
    e.preventDefault();
    openSettings();
});

closeModalBtn.addEventListener('click', closeSettings);
saveApiKeyBtn.addEventListener('click', saveApiKey);

// Close modal if clicking outside
window.addEventListener('click', (e) => {
    if (e.target === settingsModal) {
        closeSettings();
    }
});

// Load API Key on startup
let storedApiKey = localStorage.getItem('openai_api_key');
if (storedApiKey) {
    apiKeyInput.value = storedApiKey;
}

function openSettings() {
    settingsModal.classList.remove('hidden');
    apiKeyInput.value = localStorage.getItem('openai_api_key') || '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';
}

function closeSettings() {
    settingsModal.classList.add('hidden');
}

function saveApiKey() {
    const key = apiKeyInput.value.trim();
    if (key) {
        localStorage.setItem('openai_api_key', key);
        storedApiKey = key;
        closeSettings();
        alert('API Key guardada correctamente');
    } else {
        alert('Por favor ingrese una API Key válida');
    }
}

function toggleRecording() {
    if (isRecording) {
        recognition.stop();
    } else {
        recognition.start();
    }
}

function updateUIState(recording) {
    if (recording) {
        recordBtn.innerHTML = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg> Detener`;
        recordBtn.classList.add('btn-danger'); // Assuming you might add a red style
        statusBadge.classList.add('recording');
        statusText.textContent = "Escuchando...";
        recordingIndicator.classList.remove('hidden');
    } else {
        recordBtn.innerHTML = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/></svg> Iniciar Escucha`;
        recordBtn.classList.remove('btn-danger');
        statusBadge.classList.remove('recording');
        statusText.textContent = "Listo";
        recordingIndicator.classList.add('hidden');
    }
}

async function generateClinicalRecord() {
    const narrative = fullTranscript.trim() || document.getElementById('transcript-output').innerText.trim();

    // Check for API Key
    storedApiKey = localStorage.getItem('openai_api_key');
    if (!storedApiKey) {
        alert("Por favor configure su OpenAI API Key primero en Configuración.");
        openSettings();
        return;
    }

    if (!narrative || narrative === "Presione el botón del micrófono para comenzar a escuchar la consulta...") {
        alert("No hay transcripción para analizar.");
        return;
    }

    recordOutput.innerHTML = `<div class="empty-state"><p>Procesando con OpenAI (GPT-4o-mini)...</p></div>`;
    generateBtn.disabled = true;

    try {
        const responseText = await callOpenAIAPI(narrative, storedApiKey);
        // Clean up markdown code blocks if present
        const cleanText = responseText.replace(/```markdown|```/g, '');
        recordOutput.innerHTML = `<div class="clinical-record">${cleanText.replace(/\n/g, '<br>').replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')}</div>`;
    } catch (error) {
        console.error("API Error:", error);
        recordOutput.innerHTML = `<div class="empty-state" style="color: var(--danger-color)"><p>Error al generar ficha: ${error.message}</p></div>`;
    } finally {
        generateBtn.disabled = false;
    }
}

async function callOpenAIAPI(text, apiKey) {
    const API_URL = "https://api.openai.com/v1/chat/completions";

    const systemPrompt = `ACTÚA COMO un Médico Experto (Medical Scribe).
TU TAREA es analizar la siguiente transcripción de una consulta médica y generar una FICHA CLÍNICA estructurada.
NO inventes información. Si algo no se menciona, indica "No mencionado".
El formato debe ser el siguiente (usa negritas para los títulos):

**RESUMEN DE CONSULTA**
[Resumen breve del motivo de consulta]

**ANAMNESIS**
[Detalle de la historia clínica, síntomas, evolución]

**HALLAZGOS FÍSICOS**
[Examen físico si se menciona]

**DIAGNÓSTICO (O SOSPECHA)**
[Diagnósticos mencionados o deducidos claramente]

**PLAN E INDICACIONES**
[Medicamentos, estudios, recomendaciones]`;

    const payload = {
        model: "gpt-4o-mini",
        messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: `TRANSCRIPCIÓN:\n${text}` }
        ],
        temperature: 0.7
    };

    const response = await fetch(API_URL, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify(payload)
    });

    if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error?.message || 'Error en la petición a OpenAI');
    }

    const data = await response.json();
    return data.choices[0].message.content;
}
