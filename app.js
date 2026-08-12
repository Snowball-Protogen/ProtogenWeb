"use strict";

/* ============================================================
   PROTOGEN EDITOR - CLOUD VERSION
   NO PIN
============================================================ */


/* ============================================================
   SUPABASE
============================================================ */

const SUPABASE_URL =
    "https://hpxjufsnvitqsyxpveid.supabase.co";

const SUPABASE_KEY =
    "sb_publishable_x4tdtu6fYkn-j9e4tKHBJQ_5FC2nFL1";


let supabaseClient = null;

let project = null;

let selectedFace = null;
let selectedAnimation = null;
let selectedFrame = 0;
let currentFrame = null;


/* ============================================================
   SETTINGS
============================================================ */

const PROJECT_ID = 1;

const WIDTH = 64;
const HEIGHT = 32;


/* ============================================================
   ELEMENTS
============================================================ */

const appScreen =
    document.getElementById("appScreen");

const facePage =
    document.getElementById("facePage");

const previewPage =
    document.getElementById("previewPage");

const faceList =
    document.getElementById("faceList");

const faceCount =
    document.getElementById("faceCount");

const faceSearch =
    document.getElementById("faceSearch");

const projectFile =
    document.getElementById("projectFile");

const selectedFaceName =
    document.getElementById("selectedFaceName");

const selectedAnimationName =
    document.getElementById("selectedAnimationName");

const animationList =
    document.getElementById("animationList");

const frameList =
    document.getElementById("frameList");

const leftPreview =
    document.getElementById("leftPreview");

const rightPreview =
    document.getElementById("rightPreview");

const connectionStatus =
    document.getElementById("connectionStatus");


/* ============================================================
   STATUS
============================================================ */

function setStatus(
    text,
    type = "normal"
) {

    if (!connectionStatus) {
        return;
    }

    connectionStatus.textContent =
        text;


    if (type === "good") {

        connectionStatus.style.color =
            "#6fdc82";

    }
    else if (type === "error") {

        connectionStatus.style.color =
            "#ff6875";

    }
    else if (type === "loading") {

        connectionStatus.style.color =
            "#e5b94c";

    }
    else {

        connectionStatus.style.color =
            "";

    }
}


/* ============================================================
   SHOW ERROR ON PAGE
============================================================ */

function showCloudError(message) {

    if (!faceList) {
        return;
    }


    faceList.innerHTML = `
        <div class="emptyState">

            <div class="emptyIcon">
                ⚠️
            </div>

            <h3>
                Cloud connection failed
            </h3>

            <p>
                ${escapeHTML(message)}
            </p>

            <button
                onclick="startApp()"
                style="
                    margin-top:20px;
                    padding:12px 20px;
                    border:0;
                    border-radius:10px;
                    cursor:pointer;
                "
            >
                Try Again
            </button>

        </div>
    `;
}


/* ============================================================
   ESCAPE HTML
============================================================ */

function escapeHTML(value) {

    return String(value)
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#039;");
}


/* ============================================================
   CONNECT TO SUPABASE
============================================================ */

function connectSupabase() {

    if (
        typeof window.supabase ===
        "undefined"
    ) {

        throw new Error(
            "Supabase JavaScript library did not load. Check your internet connection and make sure index.html loads the Supabase script before app.js."
        );
    }


    if (
        !SUPABASE_KEY ||
        SUPABASE_KEY.includes(
            "PASTE_YOUR"
        )
    ) {

        throw new Error(
            "Your Supabase publishable key has not been entered in app.js."
        );
    }


    supabaseClient =
        window.supabase.createClient(
            SUPABASE_URL,
            SUPABASE_KEY
        );
}


/* ============================================================
   LOAD PROJECT FROM CLOUD
============================================================ */

async function loadProjectFromCloud() {

    setStatus(
        "● CONNECTING TO CLOUD",
        "loading"
    );


    console.log(
        "[Protogen] Connecting to Supabase..."
    );


    if (!supabaseClient) {

        connectSupabase();

    }


    console.log(
        "[Protogen] Reading protogen_project..."
    );


    /*
       Timeout prevents the website from being
       stuck on "Loading cloud" forever.
    */

    const timeoutPromise =
        new Promise(
            (_, reject) => {

                setTimeout(
                    () => {

                        reject(
                            new Error(
                                "Cloud request timed out after 10 seconds."
                            )
                        );

                    },
                    10000
                );

            }
        );


    const databasePromise =
        supabaseClient
            .from("protogen_project")
            .select("project")
            .eq("id", PROJECT_ID)
            .single();


    let result;


    try {

        result =
            await Promise.race([
                databasePromise,
                timeoutPromise
            ]);

    }

    catch (error) {

        console.error(
            "[Protogen] Cloud error:",
            error
        );

        setStatus(
            "● CLOUD ERROR",
            "error"
        );

        showCloudError(
            error.message
        );

        return false;
    }


    const data =
        result.data;

    const error =
        result.error;


    if (error) {

        console.error(
            "[Protogen] Supabase returned an error:",
            error
        );


        setStatus(
            "● CLOUD ERROR",
            "error"
        );


        showCloudError(
            error.message
        );


        return false;
    }


    if (
        !data ||
        !data.project
    ) {

        console.error(
            "[Protogen] No project data was returned."
        );


        setStatus(
            "● NO PROJECT",
            "error"
        );


        showCloudError(
            "The protogen_project table exists, but its project column is empty."
        );


        return false;
    }


    console.log(
        "[Protogen] Cloud project received:",
        data.project
    );


    try {

        validateProject(
            data.project
        );

    }

    catch (error) {

        console.error(
            "[Protogen] Invalid project:",
            error
        );


        setStatus(
            "● INVALID PROJECT",
            "error"
        );


        showCloudError(
            error.message
        );


        return false;
    }


    project =
        data.project;


    setStatus(
        "● CLOUD CONNECTED",
        "good"
    );


    console.log(
        "[Protogen] Project loaded successfully."
    );


    renderFaceList();


    return true;
}


/* ============================================================
   VALIDATE PROJECT
============================================================ */

function validateProject(data) {

    if (!data) {

        throw new Error(
            "Cloud project is empty."
        );

    }


    if (
        typeof data !==
        "object"
    ) {

        throw new Error(
            "Cloud project is not a JSON object."
        );

    }


    if (!data.faces) {

        throw new Error(
            'Cloud project does not contain a "faces" section.'
        );

    }


    if (
        typeof data.faces !==
        "object"
    ) {

        throw new Error(
            '"faces" is not an object.'
        );

    }
}


/* ============================================================
   RENDER FACE LIST
============================================================ */

function renderFaceList() {

    if (!faceList) {
        return;
    }


    faceList.innerHTML =
        "";


    if (
        !project ||
        !project.faces
    ) {

        showEmptyFaceList();

        return;
    }


    const names =
        Object.keys(
            project.faces
        );


    if (faceCount) {

        faceCount.textContent =
            names.length +
            (
                names.length === 1
                    ? " face"
                    : " faces"
            );

    }


    if (names.length === 0) {

        showEmptyFaceList();

        return;
    }


    const search =
        faceSearch
            ? faceSearch.value
                .trim()
                .toLowerCase()
            : "";


    let visible =
        0;


    names.forEach(
        (name, index) => {

            if (
                search &&
                !name
                    .toLowerCase()
                    .includes(search)
            ) {

                return;
            }


            const animations =
                getAnimations(
                    name
                );


            const button =
                document.createElement(
                    "button"
                );


            button.className =
                "faceItem";


            button.type =
                "button";


            button.onclick =
                () => {

                    selectFace(
                        name
                    );

                };


            const number =
                document.createElement(
                    "div"
                );


            number.className =
                "faceNumber";


            number.textContent =
                index + 1;


            const info =
                document.createElement(
                    "div"
                );


            info.className =
                "faceInfo";


            const title =
                document.createElement(
                    "div"
                );


            title.className =
                "faceName";


            title.textContent =
                name;


            const details =
                document.createElement(
                    "div"
                );


            details.className =
                "faceDetails";


            details.textContent =
                animations.length +
                (
                    animations.length === 1
                        ? " animation"
                        : " animations"
                );


            const arrow =
                document.createElement(
                    "div"
                );


            arrow.className =
                "faceArrow";


            arrow.textContent =
                "›";


            info.appendChild(
                title
            );


            info.appendChild(
                details
            );


            button.appendChild(
                number
            );


            button.appendChild(
                info
            );


            button.appendChild(
                arrow
            );


            faceList.appendChild(
                button
            );


            visible++;

        }
    );


    if (visible === 0) {

        faceList.innerHTML = `
            <div class="emptyState">

                <div class="emptyIcon">
                    🔎
                </div>

                <h3>
                    No faces found
                </h3>

                <p>
                    Try another search.
                </p>

            </div>
        `;
    }
}


/* ============================================================
   EMPTY FACE LIST
============================================================ */

function showEmptyFaceList() {

    faceList.innerHTML = `
        <div class="emptyState">

            <div class="emptyIcon">
                ☁️
            </div>

            <h3>
                No faces in cloud
            </h3>

            <p>
                Upload your Protogen project.
            </p>

        </div>
    `;
}


/* ============================================================
   SEARCH
============================================================ */

if (faceSearch) {

    faceSearch.addEventListener(
        "input",
        () => {

            renderFaceList();

        }
    );
}


/* ============================================================
   SELECT FACE
============================================================ */

function selectFace(name) {

    selectedFace =
        name;


    const animations =
        getAnimations(
            name
        );


    if (
        animations.length > 0
    ) {

        selectedAnimation =
            animations[0];

    }
    else {

        selectedAnimation =
            null;

    }


    selectedFrame =
        0;


    openSelectedFace();
}


/* ============================================================
   GET ANIMATIONS
============================================================ */

function getAnimations(
    faceName
) {

    if (
        !project ||
        !project.faces ||
        !project.faces[faceName]
    ) {

        return [];
    }


    const face =
        project.faces[
            faceName
        ];


    if (!face) {
        return [];
    }


    /*
       Normal format:
       face.animations

       Also tolerate a few common formats
       so the viewer doesn't immediately break.
    */

    if (
        face.animations &&
        typeof face.animations ===
        "object"
    ) {

        return Object.keys(
            face.animations
        );

    }


    return [];
}


/* ============================================================
   GET CURRENT ANIMATION
============================================================ */

function getCurrentAnimation() {

    if (
        !project ||
        !selectedFace ||
        !selectedAnimation
    ) {

        return null;
    }


    const face =
        project.faces[
            selectedFace
        ];


    if (
        !face ||
        !face.animations
    ) {

        return null;
    }


    return face.animations[
        selectedAnimation
    ] || null;
}


/* ============================================================
   OPEN FACE
============================================================ */

function openSelectedFace() {

    if (!selectedFace) {
        return;
    }


    if (facePage) {

        facePage.classList.add(
            "hidden"
        );

    }


    if (previewPage) {

        previewPage.classList.remove(
            "hidden"
        );

    }


    if (selectedFaceName) {

        selectedFaceName.textContent =
            selectedFace;

    }


    renderAnimations();

    renderFrames();

    loadSelectedFrame();
}


/* ============================================================
   SHOW FACE LIST
============================================================ */

function showFaceList() {

    if (previewPage) {

        previewPage.classList.add(
            "hidden"
        );

    }


    if (facePage) {

        facePage.classList.remove(
            "hidden"
        );

    }
}


/* ============================================================
   ANIMATIONS
============================================================ */

function renderAnimations() {

    if (!animationList) {
        return;
    }


    animationList.innerHTML =
        "";


    const animations =
        getAnimations(
            selectedFace
        );


    if (animations.length === 0) {

        animationList.innerHTML = `
            <div class="emptyState">
                No animations
            </div>
        `;


        if (selectedAnimationName) {

            selectedAnimationName.textContent =
                "No animation";

        }


        return;
    }


    animations.forEach(
        name => {

            const button =
                document.createElement(
                    "button"
                );


            button.className =
                "animationButton";


            button.type =
                "button";


            if (
                name ===
                selectedAnimation
            ) {

                button.classList.add(
                    "selected"
                );

            }


            button.textContent =
                name;


            button.onclick =
                () => {

                    selectedAnimation =
                        name;

                    selectedFrame =
                        0;

                    renderAnimations();

                    renderFrames();

                    loadSelectedFrame();

                };


            animationList.appendChild(
                button
            );

        }
    );


    if (selectedAnimationName) {

        selectedAnimationName.textContent =
            selectedAnimation ||
            "No animation";

    }
}


/* ============================================================
   FRAMES
============================================================ */

function renderFrames() {

    if (!frameList) {
        return;
    }


    frameList.innerHTML =
        "";


    const animation =
        getCurrentAnimation();


    if (!animation) {
        return;
    }


    if (
        !Array.isArray(
            animation.frames
        )
    ) {

        return;
    }


    animation.frames.forEach(
        (frame, index) => {

            const button =
                document.createElement(
                    "button"
                );


            button.className =
                "frameButton";


            button.type =
                "button";


            if (
                index ===
                selectedFrame
            ) {

                button.classList.add(
                    "selected"
                );

            }


            button.textContent =
                "F" +
                (index + 1);


            button.onclick =
                () => {

                    selectedFrame =
                        index;

                    renderFrames();

                    loadSelectedFrame();

                };


            frameList.appendChild(
                button
            );

        }
    );
}


/* ============================================================
   LOAD SELECTED FRAME
============================================================ */

function loadSelectedFrame() {

    const animation =
        getCurrentAnimation();


    if (!animation) {

        currentFrame =
            null;

        clearPreviews();

        return;
    }


    const frames =
        animation.frames;


    if (
        !Array.isArray(frames) ||
        frames.length === 0
    ) {

        currentFrame =
            null;

        clearPreviews();

        return;
    }


    if (
        selectedFrame < 0 ||
        selectedFrame >=
        frames.length
    ) {

        selectedFrame =
            0;

    }


    currentFrame =
        frames[
            selectedFrame
        ];


    drawPreviews(
        currentFrame
    );
}


/* ============================================================
   DRAW BOTH PANELS
============================================================ */

function drawPreviews(frame) {

    drawPanel(
        leftPreview,
        frame,
        false
    );


    drawPanel(
        rightPreview,
        frame,
        true
    );
}


/* ============================================================
   DRAW PANEL
============================================================ */

function drawPanel(
    canvas,
    frame,
    mirrored
) {

    if (!canvas) {
        return;
    }


    const ctx =
        canvas.getContext(
            "2d"
        );


    ctx.clearRect(
        0,
        0,
        canvas.width,
        canvas.height
    );


    const pixelWidth =
        canvas.width /
        WIDTH;


    const pixelHeight =
        canvas.height /
        HEIGHT;


    for (
        let y = 0;
        y < HEIGHT;
        y++
    ) {

        for (
            let x = 0;
            x < WIDTH;
            x++
        ) {

            let sourceX =
                x;


            if (mirrored) {

                sourceX =
                    WIDTH - 1 - x;

            }


            ctx.fillStyle =
                getPixel(
                    frame,
                    sourceX,
                    y
                );


            ctx.fillRect(
                x * pixelWidth,
                y * pixelHeight,
                pixelWidth + 0.5,
                pixelHeight + 0.5
            );
        }
    }
}


/* ============================================================
   GET PIXEL
============================================================ */

function getPixel(
    frame,
    x,
    y
) {

    try {

        if (
            Array.isArray(frame)
        ) {

            const row =
                frame[y];


            if (
                Array.isArray(row)
            ) {

                const pixel =
                    row[x];


                if (
                    Array.isArray(pixel) &&
                    pixel.length >= 3
                ) {

                    return rgb(
                        pixel[0],
                        pixel[1],
                        pixel[2]
                    );

                }

            }
        }

    }

    catch (error) {

        console.warn(
            "Pixel read error:",
            error
        );

    }


    return "#000000";
}


/* ============================================================
   RGB
============================================================ */

function rgb(
    r,
    g,
    b
) {

    return `
        rgb(
            ${clampColor(r)},
            ${clampColor(g)},
            ${clampColor(b)}
        )
    `;
}


/* ============================================================
   COLOR CLAMP
============================================================ */

function clampColor(value) {

    value =
        Number(value);


    if (
        !Number.isFinite(value)
    ) {

        return 0;
    }


    return Math.max(
        0,
        Math.min(
            255,
            Math.round(value)
        )
    );
}


/* ============================================================
   CLEAR PREVIEWS
============================================================ */

function clearPreviews() {

    if (leftPreview) {

        const ctx =
            leftPreview.getContext(
                "2d"
            );


        ctx.clearRect(
            0,
            0,
            leftPreview.width,
            leftPreview.height
        );

    }


    if (rightPreview) {

        const ctx =
            rightPreview.getContext(
                "2d"
            );


        ctx.clearRect(
            0,
            0,
            rightPreview.width,
            rightPreview.height
        );

    }
}


/* ============================================================
   IMPORT PROJECT
============================================================ */

if (projectFile) {

    projectFile.addEventListener(
        "change",
        async event => {

            const file =
                event.target.files[0];


            if (!file) {
                return;
            }


            try {

                const text =
                    await file.text();


                const imported =
                    JSON.parse(text);


                validateProject(
                    imported
                );


                await uploadProjectToCloud(
                    imported
                );

            }

            catch (error) {

                console.error(
                    error
                );


                alert(
                    "Could not import project:\n\n" +
                    error.message
                );

            }


            event.target.value =
                "";

        }
    );
}


/* ============================================================
   UPLOAD PROJECT
============================================================ */

async function uploadProjectToCloud(
    newProject
) {

    try {

        validateProject(
            newProject
        );


        setStatus(
            "● UPLOADING",
            "loading"
        );


        const {
            error
        } =
            await supabaseClient
                .from("protogen_project")
                .upsert(
                    {
                        id: PROJECT_ID,
                        project: newProject,
                        updated_at:
                            new Date().toISOString()
                    },
                    {
                        onConflict: "id"
                    }
                );


        if (error) {

            throw error;

        }


        project =
            newProject;


        setStatus(
            "● CLOUD UPDATED",
            "good"
        );


        renderFaceList();


        alert(
            "Your Protogen project has been saved to the cloud!"
        );


    }

    catch (error) {

        console.error(
            "Upload failed:",
            error
        );


        setStatus(
            "● UPLOAD FAILED",
            "error"
        );


        alert(
            "Cloud upload failed:\n\n" +
            error.message
        );

    }
}


/* ============================================================
   SEND TO ESP
============================================================ */

function sendToESP() {

    if (!currentFrame) {

        alert(
            "There is no frame selected."
        );

        return;
    }


    /*
       ESP32 communication will be added here.
    */


    alert(
        "Selected face:\n\n" +
        selectedFace +
        "\n\nAnimation:\n" +
        (
            selectedAnimation ||
            "None"
        ) +
        "\n\nFrame: " +
        (
            selectedFrame + 1
        ) +
        "\n\nESP32 communication isn't connected yet."
    );
}


/* ============================================================
   START APPLICATION
============================================================ */

async function startApp() {

    console.log(
        "================================"
    );

    console.log(
        "PROTOGEN EDITOR STARTING"
    );

    console.log(
        "================================"
    );


    setStatus(
        "● LOADING CLOUD",
        "loading"
    );


    if (faceList) {

        faceList.innerHTML = `
            <div class="emptyState">

                <div class="emptyIcon">
                    ☁️
                </div>

                <h3>
                    Loading cloud...
                </h3>

                <p>
                    Connecting to your Protogen project.
                </p>

            </div>
        `;

    }


    try {

        connectSupabase();


        const success =
            await loadProjectFromCloud();


        if (success) {

            console.log(
                "Protogen Editor ready."
            );

        }

    }

    catch (error) {

        console.error(
            "STARTUP ERROR:",
            error
        );


        setStatus(
            "● STARTUP ERROR",
            "error"
        );


        showCloudError(
            error.message
        );

    }
}


/* ============================================================
   START
============================================================ */

startApp();