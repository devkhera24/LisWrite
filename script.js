const transcriptTextarea = document.getElementById('transcriptArea');
const statusDisplay = document.getElementById('statusText');
const startButton = document.getElementById('startButton');
const stopButton = document.getElementById('stopButton');
const saveButton = document.getElementById('saveButton');
const clearButton = document.getElementById('clearButton');
const micButton = document.getElementById('micButton');
const rotatingCircle = document.getElementById('rotatingCircle');
const microphoneIcon = document.getElementById('microphoneIcon');
const notesList = document.getElementById('notesList');
const characterCount = document.getElementById('characterCount');

const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition || null;
let recognition = null;
let isListening = false;


if (SpeechRecognition) {
  recognition = new SpeechRecognition();
  recognition.lang = 'en-US';
  recognition.interimResults = true;
  recognition.maxAlternatives = 1;

  recognition.onstart = function() {
    isListening = true;
    updateMicrophoneUI();
    statusDisplay.textContent = 'Status: listening...';
  };


  recognition.onend = function() {
    isListening = false;
    updateMicrophoneUI();
    statusDisplay.textContent = 'Status: idle';
  };


  recognition.onerror = function(event) {
    isListening = false;
    updateMicrophoneUI();
    console.error('Speech recognition error', event);
    statusDisplay.textContent = 'Status: error - ' + (event.error || 'unknown');
  };

  recognition.onresult = function(event) {
    let finalText = '';
    let interimText = '';
    
    for (let i = 0; i < event.results.length; i++) {
      const result = event.results[i];
      if (result.isFinal) {
        finalText += result[0].transcript;
      } else {
        interimText += result[0].transcript;
      }
    }
    transcriptTextarea.value = (finalText + (interimText ? ' ' + interimText : '')).trim();
    updateCharacterCounter();
  };
} else {

  statusDisplay.textContent = 'Status: Speech recognition not supported in this browser';
  startButton.disabled = true;
  stopButton.disabled = true;
  micButton.style.opacity = '0.5';
  micButton.style.cursor = 'not-allowed';
}

function updateMicrophoneUI() {
  if (isListening) {
    micButton.classList.add('listening');
  } else {
    micButton.classList.remove('listening');
  }
}

function updateCharacterCounter() {
  const chars = transcriptTextarea.value.length;
  characterCount.textContent = chars + ' characters';
}

function startListening() {
  if (!recognition) return;
  try {
    recognition.start();
  } catch (err) {
  }
}

function stopListening() {
  if (!recognition) return;
  recognition.stop();
}

micButton.addEventListener('click', function() {
  if (!recognition) return;
  if (!isListening) {
    startListening();
  } else {
    stopListening();
  }
});

startButton.addEventListener('click', function() {
  startListening();
});

stopButton.addEventListener('click', function() {
  stopListening();
});

clearButton.addEventListener('click', function() {
  transcriptTextarea.value = '';
  updateCharacterCounter();
});

const NOTES_KEY = 'liswrite_saved_notes';

function saveNoteToStorage() {
  const text = transcriptTextarea.value.trim();
  
  if (!text) {
    alert('Nothing to save - please speak something or type in the box');
    return;
  }
  
  const allNotes = getAllNotes();
  

  const noteId = 'note_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7);
  
  allNotes.push({
    id: noteId,
    text: text,
    created: Date.now()
  });
  
  localStorage.setItem(NOTES_KEY, JSON.stringify(allNotes));
  displayAllNotes();
  transcriptTextarea.value = '';
  updateCharacterCounter();
}

function getAllNotes() {
  try {
    const savedData = localStorage.getItem(NOTES_KEY);
    return savedData ? JSON.parse(savedData) : [];
  } catch (error) {
    console.error('Error loading notes', error);
    return [];
  }
}

function deleteNote(noteId) {
  let allNotes = getAllNotes();
  allNotes = allNotes.filter(function(note) {
    return note.id !== noteId;
  });
  localStorage.setItem(NOTES_KEY, JSON.stringify(allNotes));
  displayAllNotes();
}

function displayAllNotes() {
  const allNotes = getAllNotes();
  const reversedNotes = allNotes.slice().reverse(); 
  
  notesList.innerHTML = '';
  
  if (reversedNotes.length === 0) {
    notesList.innerHTML = '<div style="color: #888; font-size: 1.3rem">No notes yet - save something to get started!</div>';
    return;
  }
  
  for (let i = 0; i < reversedNotes.length; i++) {
    const note = reversedNotes[i];
    
    const noteContainer = document.createElement('div');
    noteContainer.className = 'note-item';
    
    const contentWrapper = document.createElement('div');
    contentWrapper.className = 'note-content-wrapper';
    
    const noteIdDisplay = document.createElement('div');
    noteIdDisplay.className = 'note-id';
    noteIdDisplay.textContent = 'id: ' + note.id;
    
    const noteTextDisplay = document.createElement('div');
    noteTextDisplay.className = 'note-text';
    noteTextDisplay.textContent = note.text;
    
    contentWrapper.appendChild(noteIdDisplay);
    contentWrapper.appendChild(noteTextDisplay);
    
    const buttonsWrapper = document.createElement('div');
    buttonsWrapper.className = 'note-buttons';
    
    const copyButton = document.createElement('button');
    copyButton.className = 'button';
    copyButton.textContent = 'Copy';
    copyButton.addEventListener('click', function() {
      copyToClipboard(note.text);
    });
    
    const deleteButton = document.createElement('button');
    deleteButton.className = 'button';
    deleteButton.textContent = 'Delete';
    deleteButton.addEventListener('click', function() {
      if (confirm('Are you sure you want to delete this note?')) {
        deleteNote(note.id);
      }
    });
    
    buttonsWrapper.appendChild(copyButton);
    buttonsWrapper.appendChild(deleteButton);
    
    noteContainer.appendChild(contentWrapper);
    noteContainer.appendChild(buttonsWrapper);
    notesList.appendChild(noteContainer);
  }
}

function copyToClipboard(text) {
  if (navigator.clipboard) {
    navigator.clipboard.writeText(text).then(function() {
      alert('Copied to clipboard!');
    }).catch(function(error) {
      console.error('Copy failed', error);
      alert('Unable to copy');
    });
  } else {
    alert('Copy not supported in this browser');
  }
}

saveButton.addEventListener('click', function() {
  saveNoteToStorage();
});

transcriptTextarea.addEventListener('input', function() {
  updateCharacterCounter();
});

window.addEventListener('beforeunload', function() {
  if (recognition && isListening) {
    recognition.stop();
  }
});
displayAllNotes();
updateCharacterCounter();