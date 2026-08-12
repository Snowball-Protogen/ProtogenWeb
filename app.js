/* =========================================================
   PROTOGEN CONTROL
   ========================================================= */

let faces = [];
let currentFace = null;

let currentMode = "camera";

let connected = false;

let selectedUploadFile = null;


/* =========================================================
   SUPABASE
   ========================================================= */

async function supabaseRequest(path, options = {}) {

    const response = await fetch(
        `${SUPABASE_URL}/rest/v1/${path}`,
        {
            ...options,

            headers: {
                "apikey": SUPABASE_ANON_KEY,
                "Authorization": `Bearer ${SUPABASE_ANON_KEY}`,

                "Content-Type": "application/json",

                ...(options.headers || {})
            }
        }
    );

    if (!response.ok) {

        const text = await response.text();

        throw new Error(
            `Supabase error ${response.status}: ${text}`
        );
    }

    const text = await response.text();

    return text ? JSON.parse(text) : null;
}


/* =========================================================
   NAVIGATION
   ========================================================= */

function showPage(page) {

    document.querySelectorAll(".page").forEach(element => {

        element.classList.remove("active");

    });

    const target = document.getElementById(`page-${page}`);

    if (target) {

        target.classList.add("active");

    }


    document.querySelectorAll(".nav-button").forEach(button => {

        button.classList.remove("active");

        if (button.dataset.page === page) {

            button.classList.add("active");

        }

    });


    const titles = {

        home: [
            "Protogen Control",
            connected
                ? "Your Protogen is ready"
                : "Connect your Protogen to begin"
        ],

        faces: [
            "Face Library",
            "Browse your saved faces"
        ],

        control: [
            "Control Panel",
            "Control your connected Protogen"
        ],

        manual: [
            "Manual Select",
            "Choose a face manually"
        ],

        camera: [
            "Camera Expressions",
            "Expression detection"
        ],

        upload: [
            "Upload Project",
            "Upload your faces.json to the cloud"
        ]

    };


    if (titles[page]) {

        document.getElementById("pageTitle").textContent =
            titles[page][0];

        document.getElementById("pageSubtitle").textContent =
            titles[page][1];

    }

}


/* =========================================================
   NAV BUTTONS
   ========================================================= */

document.addEventListener("click", event => {

    const button = event.target.closest("[data-page]");

    if (!button) return;

    const page = button.dataset.page;

    if (
        button.classList.contains("connected-only") &&
        !connected
    ) {

        return;

    }

    showPage(page);

});


/* =========================================================
   CONNECTION UI
   ========================================================= */

function setConnectionState(state, name = "Protogen") {

    connected = state === "connected";

    const statusDot =
        document.getElementById("statusDot");

    const topStatusDot =
        document.getElementById("topStatusDot");

    const statusText =
        document.getElementById("statusText");

    const topStatus =
        document.getElementById("topStatus");

    const deviceName =
        document.getElementById("deviceName");

    const welcomeName =
        document.getElementById("welcomeName");

    const connectionPanel =
        document.getElementById("connectionPanel");

    const connectedPanel =
        document.getElementById("connectedPanel");


    statusDot.className = "status-dot";

    topStatusDot.className = "status-dot";


    if (state === "connected") {

        statusDot.classList.add("green");

        topStatusDot.classList.add("green");

        statusText.textContent = "Connected";

        topStatus.textContent = "Connected";

        deviceName.textContent = name;

        welcomeName.textContent = name;

        connectionPanel.classList.add("hidden");

        connectedPanel.classList.remove("hidden");

        document
            .querySelectorAll(".connected-only")
            .forEach(element => {
                element.style.display = "";
            });

    }


    else if (state === "viewing") {

        statusDot.classList.add("orange");

        topStatusDot.classList.add("orange");

        statusText.textContent = "Viewing mode";

        topStatus.textContent = "Viewing mode";

        deviceName.textContent = "No Protogen";

        connectionPanel.classList.remove("hidden");

        connectedPanel.classList.add("hidden");

    }


    else {

        statusDot.classList.add("red");

        topStatusDot.classList.add("red");

        statusText.textContent = "Not connected";

        topStatus.textContent = "Not connected";

        deviceName.textContent = "No Protogen";

        connectionPanel.classList.remove("hidden");

        connectedPanel.classList.add("hidden");

    }

}


/* =========================================================
   DEFAULT STATE
   ========================================================= */

setConnectionState("viewing");


/* =========================================================
   LOAD LOCAL FACES.JSON
   ========================================================= */

async function loadLocalFaces() {

    try {

        const response = await fetch("faces.json", {
            cache: "no-store"
        });

        if (!response.ok) {

            throw new Error("faces.json not found");

        }

        const data = await response.json();

        processFaceData(data);

        console.log(
            "Loaded faces.json:",
            faces.length,
            "faces"
        );

    }

    catch (error) {

        console.log(
            "No local faces.json:",
            error.message
        );

        await loadCloudFaces();

    }

}


/* =========================================================
   LOAD CLOUD FACES
   ========================================================= */

async function loadCloudFaces() {

    try {

        const rows = await supabaseRequest(
            "face_projects?select=*&order=created_at.desc&limit=1"
        );

        if (!rows || !rows.length) {

            showNoFaces();

            return;

        }

        const project = rows[0];

        processFaceData(project.data);

        console.log(
            "Loaded cloud project:",
            project.name
        );

    }

    catch (error) {

        console.error(
            "Cloud loading failed:",
            error
        );

        showNoFaces();

    }

}


/* =========================================================
   PROCESS FACE DATA
   ========================================================= */

function processFaceData(data) {

    /*
       Supports several possible faces.json layouts.

       Example:

       {
           "faces": [
               {
                   "name": "Idle",
                   "pixels": [...]
               }
           ]
       }

       OR:

       {
           "Idle": {...},
           "Happy": {...}
       }
    */


    if (!data) {

        faces = [];

        renderFaces();

        return;

    }


    if (Array.isArray(data)) {

        faces = data;

    }

    else if (Array.isArray(data.faces)) {

        faces = data.faces;

    }

    else if (typeof data.faces === "object") {

        faces = Object.entries(data.faces)
            .map(([name, value]) => {

                return {
                    name,
                    ...value
                };

            });

    }

    else {

        faces = Object.entries(data)
            .filter(([key, value]) => {

                return (
                    typeof value === "object" &&
                    value !== null
                );

            })
            .map(([name, value]) => {

                return {
                    name,
                    ...value
                };

            });

    }


    faces = faces.map((face, index) => {

        return {
            ...face,

            name:
                face.name ||
                face.Name ||
                `Face ${index + 1}`

        };

    });


    renderFaces();

    renderManualFaces();

    if (faces.length > 0) {

        setCurrentFace(faces[0]);

    }

}


/* =========================================================
   NO FACES
   ========================================================= */

function showNoFaces() {

    document.getElementById("faceGrid").innerHTML = `

        <div class="loading-card">

            No faces found.

            <br><br>

            Put your faces.json beside index.html
            or upload a project to the cloud.

        </div>

    `;

    document.getElementById("manualFaceGrid").innerHTML = `

        <div class="loading-card">

            No faces available.

        </div>

    `;

}


/* =========================================================
   FIND PIXEL DATA
   ========================================================= */

function getPixelData(face) {

    if (Array.isArray(face.pixels)) {

        return face.pixels;

    }

    if (Array.isArray(face.leds)) {

        return face.leds;

    }

    if (Array.isArray(face.data)) {

        return face.data;

    }

    if (Array.isArray(face.matrix)) {

        return face.matrix;

    }

    return null;

}


/* =========================================================
   CREATE LED PREVIEW
   ========================================================= */

function createLedPreview(face, size = "normal") {

    const container =
        document.createElement("div");

    container.className =
        `led-preview ${size}`;

    const data = getPixelData(face);


    if (!data) {

        container.innerHTML = `

            <div style="
                color:#596575;
                font-size:11px;
                text-align:center;
            ">
                LED data unavailable
            </div>

        `;

        return container;

    }


    let rows = [];

    let width = 16;

    let height = 8;


    /*
       2D array:

       [
          [0,1,0],
          [1,1,1]
       ]
    */

    if (
        Array.isArray(data[0])
    ) {

        rows = data;

        height = rows.length;

        width = Math.max(
            ...rows.map(row => row.length)
        );

    }


    /*
       Flat array.
    */

    else {

        width =
            face.width ||
            face.cols ||
            16;

        height =
            face.height ||
            face.rows ||
            Math.ceil(
                data.length / width
            );

        for (
            let y = 0;
            y < height;
            y++
        ) {

            rows.push(
                data.slice(
                    y * width,
                    (y + 1) * width
                )
            );

        }

    }


    const matrix =
        document.createElement("div");

    matrix.className =
        "led-matrix";


    matrix.style.gridTemplateColumns =
        `repeat(${width}, 1fr)`;


    for (
        let y = 0;
        y < height;
        y++
    ) {

        for (
            let x = 0;
            x < width;
            x++
        ) {

            const pixel =
                document.createElement("div");

            pixel.className =
                "led-pixel";


            const value =
                rows[y]?.[x];


            if (
                value === 1 ||
                value === true ||
                value === "1" ||
                value === "#" ||
                value === "on"
            ) {

                pixel.classList.add("on");

            }


            matrix.appendChild(pixel);

        }

    }


    container.appendChild(matrix);

    return container;

}


/* =========================================================
   RENDER FACE LIBRARY
   ========================================================= */

function renderFaces() {

    const grid =
        document.getElementById("faceGrid");


    if (!faces.length) {

        showNoFaces();

        return;

    }


    grid.innerHTML = "";


    faces.forEach(face => {

        const card =
            document.createElement("div");

        card.className =
            "face-card";


        card.appendChild(
            createLedPreview(face)
        );


        const name =
            document.createElement("div");

        name.className =
            "face-name";

        name.textContent =
            face.name;


        card.appendChild(name);


        if (face.description) {

            const description =
                document.createElement("div");

            description.className =
                "face-description";

            description.textContent =
                face.description;

            card.appendChild(description);

        }


        card.addEventListener(
            "click",
            () => openFace(face)
        );


        grid.appendChild(card);

    });

}


/* =========================================================
   MANUAL FACE GRID
   ========================================================= */

function renderManualFaces() {

    const grid =
        document.getElementById(
            "manualFaceGrid"
        );


    grid.innerHTML = "";


    faces.forEach(face => {

        const card =
            document.createElement("div");

        card.className =
            "face-card";


        card.appendChild(
            createLedPreview(face)
        );


        const name =
            document.createElement("div");

        name.className =
            "face-name";

        name.textContent =
            face.name;


        card.appendChild(name);


        card.addEventListener(
            "click",
            () => {

                setCurrentFace(face);

                sendFaceToProtogen(face);

            }
        );


        grid.appendChild(card);

    });

}


/* =========================================================
   CURRENT FACE
   ========================================================= */

function setCurrentFace(face) {

    if (!face) return;

    currentFace = face;


    document.getElementById(
        "currentFaceName"
    ).textContent =
        face.name;


    const currentPreview =
        document.getElementById(
            "currentFacePreview"
        );


    currentPreview.innerHTML = "";

    currentPreview.appendChild(
        createLedPreview(face, "large")
    );


    document.getElementById(
        "cameraExpression"
    ).textContent =
        face.name;


    const cameraPreview =
        document.getElementById(
            "cameraLedPreview"
        );


    cameraPreview.innerHTML = "";

    cameraPreview.appendChild(
        createLedPreview(face)
    );

}


/* =========================================================
   FACE MODAL
   ========================================================= */

function openFace(face) {

    currentFace = face;


    document.getElementById(
        "modalFaceName"
    ).textContent =
        face.name;


    const preview =
        document.getElementById(
            "modalLedPreview"
        );


    preview.innerHTML = "";

    preview.appendChild(
        createLedPreview(face, "huge")
    );


    document
        .getElementById("faceModal")
        .classList.remove("hidden");

}


document
    .getElementById("closeModal")
    .addEventListener(
        "click",
        () => {

            document
                .getElementById("faceModal")
                .classList.add("hidden");

        }
    );


document
    .querySelector(".modal-background")
    .addEventListener(
        "click",
        () => {

            document
                .getElementById("faceModal")
                .classList.add("hidden");

        }
    );


document
    .getElementById("useFaceButton")
    .addEventListener(
        "click",
        () => {

            if (!currentFace) return;

            setCurrentFace(currentFace);

            sendFaceToProtogen(currentFace);

            document
                .getElementById("faceModal")
                .classList.add("hidden");

        }
    );


/* =========================================================
   MODE
   ========================================================= */

document
    .getElementById("cameraModeButton")
    .addEventListener(
        "click",
        () => setMode("camera")
    );


document
    .getElementById("manualModeButton")
    .addEventListener(
        "click",
        () => setMode("manual")
    );


function setMode(mode) {

    currentMode = mode;


    const cameraButton =
        document.getElementById(
            "cameraModeButton"
        );

    const manualButton =
        document.getElementById(
            "manualModeButton"
        );


    cameraButton.classList.toggle(
        "active",
        mode === "camera"
    );


    manualButton.classList.toggle(
        "active",
        mode === "manual"
    );


    document.getElementById(
        "modeText"
    ).textContent =
        mode === "camera"
            ? "Camera mode active"
            : "Manual mode active";


    sendModeToProtogen(mode);

}


/* =========================================================
   PROTOGEN COMMUNICATION PLACEHOLDER
   ========================================================= */

function sendFaceToProtogen(face) {

    console.log(
        "SEND FACE TO ESP32:",
        face.name,
        face
    );

    /*
       When your ESP32 is ready, this is where
       Bluetooth/Web Bluetooth communication will go.

       Example later:

       bluetoothCharacteristic.writeValue(...)
    */

}


function sendModeToProtogen(mode) {

    console.log(
        "SEND MODE TO ESP32:",
        mode
    );

}


/* =========================================================
   FILE PICKER
   ========================================================= */

document
    .getElementById("faceFile")
    .addEventListener(
        "change",
        event => {

            const file =
                event.target.files[0];

            selectedUploadFile =
                file || null;


            document.getElementById(
                "fileName"
            ).textContent =
                file
                    ? file.name
                    : "Choose faces.json";

        }
    );


/* =========================================================
   UPLOAD PROJECT
   ========================================================= */

document
    .getElementById("uploadButton")
    .addEventListener(
        "click",
        uploadProject
    );


async function uploadProject() {

    const status =
        document.getElementById(
            "uploadStatus"
        );


    status.textContent = "";


    if (!selectedUploadFile) {

        status.textContent =
            "Choose your faces.json first.";

        return;

    }


    const pin =
        document.getElementById(
            "uploadPin"
        ).value;


    if (pin !== "1010") {

        status.textContent =
            "Incorrect upload code.";

        return;

    }


    try {

        status.textContent =
            "Reading faces.json...";


        const text =
            await selectedUploadFile.text();


        const data =
            JSON.parse(text);


        status.textContent =
            "Uploading to cloud...";


        await supabaseRequest(
            "face_projects",
            {
                method: "POST",

                headers: {
                    "Prefer": "return=minimal"
                },

                body: JSON.stringify({

                    name:
                        selectedUploadFile.name,

                    data: data

                })

            }
        );


        status.textContent =
            "✓ Project uploaded successfully.";


        processFaceData(data);


    }

    catch (error) {

        console.error(error);

        status.textContent =
            "Upload failed: " +
            error.message;

    }

}


/* =========================================================
   RELOAD
   ========================================================= */

document
    .getElementById("reloadFaces")
    .addEventListener(
        "click",
        async () => {

            await loadLocalFaces();

        }
    );


/* =========================================================
   START
   ========================================================= */

loadLocalFaces();