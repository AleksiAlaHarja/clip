import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getFirestore, collection, doc, onSnapshot, addDoc, serverTimestamp, deleteDoc, query, orderBy } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

const firebaseConfig = {
    apiKey: "YOUR_API_KEY_HERE",
    authDomain: "your-project-id.firebaseapp.com",
    projectId: "your-project-id",
    storageBucket: "your-project-id.firebasestorage.app",
    messagingSenderId: "YOUR_SENDER_ID",
    appId: "YOUR_APP_ID"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

let currentBoard = "";
let unsubscribe = null;

const generateId = () => {
    const chars = 'abcdefghijkmnpqrstuvwxyz123456789';
    return Array.from({length: 4}, () => chars[Math.floor(Math.random() * chars.length)]).join('');
};

function switchBoard() {
    if (unsubscribe) unsubscribe();
    if (!window.location.hash || window.location.hash.length < 2) {
        window.location.hash = generateId();
        return; 
    }
    currentBoard = window.location.hash.substring(1).toLowerCase();
    document.getElementById('displayId').innerText = "ID: " + currentBoard;
    const qrElem = document.getElementById('qrcode');
    qrElem.innerHTML = ''; 
    new QRCode(qrElem, { text: window.location.href, width: 80, height: 80 });
    listen(currentBoard);
}

window.addEventListener('hashchange', switchBoard);

function showToast(text, colorClass) {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast ${colorClass}`;
    toast.innerText = text;
    container.appendChild(toast);
    // Kesto pidennetty 2000ms (sama kuin CSS-animaatio)
    setTimeout(() => toast.remove(), 2000); 
}

window.toggleQR = () => {
    document.getElementById('qrcode').classList.toggle('large');
};

document.getElementById('displayId').onclick = () => {
    navigator.clipboard.writeText(window.location.href);
    showToast("Link Copied", "green");
};

document.getElementById('goBtn').onclick = () => {
    const val = document.getElementById('joinInput').value.trim().toLowerCase();
    if(val) window.location.hash = val;
};

function listen(boardId) {
    const q = query(collection(db, "boards", boardId, "clips"), orderBy("timestamp", "desc"));
    unsubscribe = onSnapshot(q, (snap) => {
        const hist = document.getElementById('history');
        hist.innerHTML = '';

        if (snap.empty) {
            const emptyDiv = document.createElement('div');
            emptyDiv.className = 'clip empty-state';
            emptyDiv.innerHTML = `
                <div style="text-align:center; padding: 20px;">
                    <p style="font-weight:bold; margin-bottom:10px;">Empty board</p>
                    <p style="font-size:0.85rem; color:#888;">
                        • Paste (Ctrl+V)<br>
                        • Drag & drop any file<br>
                        • Tap "Paste" below
                    </p>
                </div>
            `;
            hist.appendChild(emptyDiv);
            return;
        }

        snap.forEach((dDoc) => {
            const data = dDoc.data();
            const isText = data.type === 'text';
            const div = document.createElement(isText ? 'div' : 'a');
            div.className = 'clip';
            
            if (!isText) {
                div.href = data.url;
                div.target = "_blank";
                
                // Puretaan URL:sta alkuperäinen nimi (ohitetaan ID ja numero-osa)
                const fullFilename = data.url.split('/').pop(); // esim: id_000016_my_video.mp4
                const parts = fullFilename.split('_');
                // Alkuperäinen nimi alkaa kolmannesta osasta (ID_NUMERO_NIMI)
                const originalName = parts.slice(2).join('_'); 
                
                div.setAttribute('download', originalName); 
                div.style.textDecoration = "none";
                div.style.color = "inherit";
                div.style.display = "block";

                const isImage = /\.(jpg|jpeg|png|gif|webp|svg)$/i.test(data.url);

                if (isImage) {
                    const img = new Image(); 
                    img.src = data.url;
                    div.appendChild(img);
                    div.onclick = (e) => {
                        if (e.button === 0) {
                            e.preventDefault(); 
                            div.classList.add('highlight-yellow');
                            showToast("Try long press / Right click", "yellow");
                            setTimeout(() => div.classList.remove('highlight-yellow'), 1000);
                        }
                    };
                } else {
                    const fileCard = document.createElement('div');
                    fileCard.className = 'file-card';
                    fileCard.innerHTML = `
                        <svg class="file-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <path d="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"></path>
                            <polyline points="13 2 13 9 20 9"></polyline>
                        </svg>
                        <div class="file-info">
                            <div class="file-name">${originalName}</div>
                            <div class="file-size">${data.size || ''}</div>
                        </div>
                    `;
                    div.appendChild(fileCard);
                }
            } else {
                // Tekstiosio
                const textSpan = document.createElement('span');
                textSpan.innerText = data.content;
                div.appendChild(textSpan);
                div.onclick = () => {
                    navigator.clipboard.writeText(data.content);
                    div.classList.add('highlight-green');
                    showToast("Copied to Clipboard", "green");
                    setTimeout(() => div.classList.remove('highlight-green'), 1000);
                };
            }
            
            const del = document.createElement('button');
            del.className = 'delete-btn'; del.innerHTML = '×';
            del.onclick = (e) => { 
                e.preventDefault();
                e.stopPropagation(); 
                deleteDoc(doc(db, "boards", boardId, "clips", dDoc.id)); 
            };
            div.appendChild(del);
            hist.appendChild(div);
        });
    });
}

async function upload(file) {
    const fd = new FormData();
    fd.append("file", file);
    fd.append("board_id", currentBoard);
    
    const sizeStr = file.size < 1024 * 1024 
        ? (file.size / 1024).toFixed(1).replace('.', ',') + " KB"
        : (file.size / (1024 * 1024)).toFixed(1).replace('.', ',') + " MB";

    try {
        const resp = await fetch("upload.php", { method: "POST", body: fd });
        const result = await resp.text(); 
        if (!resp.ok || result.startsWith("Error")) throw new Error(result || "Server error");

        const fileUrl = result.trim();
        await addDoc(collection(db, "boards", currentBoard, "clips"), { 
            type: 'file', 
            url: fileUrl, 
            size: sizeStr,
            timestamp: serverTimestamp() 
        });
    } catch (e) { 
        showToast("Upload error: " + e.message, "yellow"); 
    }
}

window.addEventListener('dragover', (e) => e.preventDefault());
window.addEventListener('drop', (e) => {
    e.preventDefault();
    const files = e.dataTransfer.files;
    if (files.length > 0) upload(files[0]);
});

window.addEventListener('paste', (e) => {
    for (let item of e.clipboardData.items) {
        if (item.kind === 'file') {
            upload(item.getAsFile());
        } else if (item.type === "text/plain") {
            item.getAsString(t => addDoc(collection(db, "boards", currentBoard, "clips"), { 
                type: 'text', content: t, timestamp: serverTimestamp() 
            }));
        }
    }
});

window.addEventListener('manualPaste', (e) => addDoc(collection(db, "boards", currentBoard, "clips"), { 
    type: 'text', content: e.detail, timestamp: serverTimestamp() 
}));

window.addEventListener('manualPasteFile', (e) => {
    upload(e.detail);
});

switchBoard();