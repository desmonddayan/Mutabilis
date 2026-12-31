import { API_URL } from "./config";
import './popup.css'
import Routine from './Routine'
import DiaryEntry from './DiaryEntry'
import {useEffect, useRef, useState} from "react";
import {supabase} from "./supabaseClient.js";


export function PopUp({popUpState, setPopUpStateFalse, day, month, year, session, refreshState}) {

    const [savedDailyEntry, setSavedDailyEntry] = useState(null);
    const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    const [sleepCount, setSleepCount] = useState(8);
    const [waterCount, setWaterCount] = useState(2);
    const [stressCount, setStressCount] = useState(0);
    const [stressUnit, setStressUnit] = useState("None");
    const [waterUnitState, setWaterUnitState] = useState("Litres");
    const recognitionRef = useRef(null);
    const existingTextRef = useRef("")
    const [selectedRoutineArray, setSelectedRoutineArray] = useState([])
    const [diaryEntry, setDiaryEntry] = useState("");
    const [isRecording, setIsRecording] = useState(false);
    const [leftFacePhoto, setLeftFacePhoto] = useState("");
    const [middleFacePhoto, setMiddleFacePhoto] = useState("");
    const [rightFacePhoto, setRightFacePhoto] = useState("");
    const [photoFiles, setPhotoFiles] = useState({left: null, middle: null, right: null});

    const date = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

    useEffect(() => {
        if (popUpState) {
            document.body.style.overflow = 'hidden';
        }
        return () => {
            document.body.style.overflow = 'unset';
        }
    }, [popUpState])

    const resetForm = () => {
        setSavedDailyEntry(null)
        setDiaryEntry("")
        setWaterCount(2)
        setWaterUnitState("Litres")
        setStressUnit("None")
        setStressCount(0)
        setSleepCount(8)
        setSelectedRoutineArray([])
        setLeftFacePhoto("")
        setMiddleFacePhoto("")
        setRightFacePhoto("")
        setPhotoFiles({ left: null, middle: null, right: null })
    }

    const getSavedDailyEntry = async () => {
        if (!session) return;
        resetForm();

        const date = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        try{
            const response = await fetch(`${API_URL}/api/v1/dailyEntry/get?date=${date}`,
                {
                    method: 'GET',
                    headers: {'Authorization': `Bearer ${session.access_token}`}
                })
            if(!response.ok){
                console.log("Error fetching routine")
                return
            }
            if (response.status === 204 || response.status === 404) {
                setSavedDailyEntry(null)
                return
            }

            const text = await response.text()
            if (!text) {
                setSavedDailyEntry(null)
                return
            }
            const data = JSON.parse(text)
            setSavedDailyEntry(data)
            setDiaryEntry(data.diaryEntry ?? "")
            setWaterCount(data.waterCount ?? 2)
            setWaterUnitState(data.waterUnitState ?? "Litres")
            const stressLevels = ["None", "Mild", "Moderate", "High", "Severe"]
            setStressUnit(data.stressUnit ?? "None")
            setStressCount(Math.max(0, stressLevels.indexOf(data.stressUnit ?? "None")))
            setSleepCount(data.sleepCount ?? 8)
            setSelectedRoutineArray(data.routineIds ?? [])

            const paths = [data.leftFacePhotoPath, data.middleFacePhotoPath, data.rightFacePhotoPath].filter(Boolean)

            if (paths.length > 0) {
                const { data: signed, error } = await supabase.storage
                    .from("skin-photos")
                    .createSignedUrls(paths, 3600)

                if (error) {
                    console.log(error)
                } else {
                    const urlByPath = Object.fromEntries(signed.map(d => [d.path, d.signedUrl]))
                    setLeftFacePhoto(urlByPath[data.leftFacePhotoPath] ?? null)
                    setMiddleFacePhoto(urlByPath[data.middleFacePhotoPath] ?? null)
                    setRightFacePhoto(urlByPath[data.rightFacePhotoPath] ?? null)
                }
            }
        }
        catch(error){
            console.log(error)
        }
    }

    useEffect(() => {
        if (!popUpState || !session || day == null || month == null || year == null) return
        getSavedDailyEntry()
    }, [session?.user?.id, year, month, day, popUpState])

    if (popUpState === false) {
        return null
    }

    function waterUnitFunction(count){
        if(waterUnitState === "Litres"){
            if(count === 1){
                setWaterUnitState("Litre");
                return "Litre";
            }
            else{setWaterUnitState("Litres");
                return "Litres";}
        }
        else{
            if(count === 1){
                setWaterUnitState("Cup");
                return "Cup";
            }
            else{
                setWaterUnitState("Cups");
                return "Cups";
            }
        }
    }
    function stressUnitFunction(count){
        const stressLevels = ["None", "Mild", "Moderate", "High", "Severe"];
        setStressUnit(stressLevels[count]);
        return stressLevels[count];
    }

    function setIsRecordingFalse(){
        if(recognitionRef.current){
            recognitionRef.current.onend = () => {
                setDiaryEntry(prev => prev + ". ");
                existingTextRef.current = existingTextRef.current + ". ";
            }
            recognitionRef.current.stop();
            setIsRecording(false);
        }
    }

    function handlePhotoSubmission(slot, event){
        const file = event.target.files[0];
        if (!file) return;

        const photoUrl = URL.createObjectURL(file);

        setPhotoFiles(prev => ({...prev, [slot]: file}))

        if(slot === "left"){
            setLeftFacePhoto(photoUrl);
        }
        else if (slot === "middle"){
            setMiddleFacePhoto(photoUrl);
        }
        else if (slot === "right"){
            setRightFacePhoto(photoUrl);
        }

        event.target.value = "";
    }

    const resizeImage = async(file, maxSize = 1200) => {
        const bitmap = await createImageBitmap(file)
        const scale = Math.min(1, maxSize / Math.max(bitmap.width, bitmap.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(bitmap.width * scale);
        canvas.height = Math.round(bitmap.height * scale);
        canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
        return new Promise((resolve => canvas.toBlob(resolve, "image/jpeg", 0.8)));
    }

    const uploadFacePhoto = async(file, date, slot) => {
        const blob = await resizeImage(file);
        if(!blob) return null;
        const path = `${session.user.id}/${date}/${slot}.jpg`;

        const {error} = await supabase.storage.from("skin-photos").upload(path, blob, {upsert: true, contentType: "image/jpeg"});

        if(error){
            console.log(error)
            return null
        }
        return path
    }

    const handleDailyEntry = async(diaryEntry, sleepCount, waterCount, waterUnitState, stressUnit, selectedRoutineArray) => {
        const date = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        const paths = {}

        for(const slot of ["left","middle","right"]){
            const file = photoFiles[slot]
            if (!file) continue;

            const path = await uploadFacePhoto(file, date, slot);
            if(!path) return;
            paths[slot] = path;
        }

        const response = await fetch(`${API_URL}/api/v1/dailyEntry/add`, {
            method: 'POST',
            headers: {'Authorization': `Bearer ${session.access_token}`, "Content-Type": "application/json"},
            body: JSON.stringify({
                entryDate: date,
                diaryEntry,
                waterCount,
                waterUnitState,
                stressUnit,
                sleepCount,
                leftFacePhotoPath: paths.left ?? null,
                middleFacePhotoPath: paths.middle ?? null,
                rightFacePhotoPath: paths.right ?? null,
                routineIds: selectedRoutineArray
            })
        })
        await refreshState?.();
    }

    const handleDailyEntryDelete = async () => {
        try {
            const response = await fetch(`${API_URL}/api/v1/dailyEntry/delete?date=${date}`, {
                method: 'DELETE',
                headers: {'Authorization': `Bearer ${session.access_token}`}
            })
            if (!response.ok) {
                console.log("Delete failed", response.status)
                return
            }
            await refreshState?.()
            setPopUpStateFalse()
        } catch (error) {
            console.log(error)
        }
    }

    const handleDailyEntryUpdate = async() => {

        const date = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        const paths = {}

        for(const slot of ["left","middle","right"]){
            const file = photoFiles[slot]
            if (!file) continue;

            const path = await uploadFacePhoto(file, date, slot);
            if(!path) return;
            paths[slot] = path;
        }

        const response = await fetch(`${API_URL}/api/v1/dailyEntry/update`, {
            method: 'PUT',
            headers: {'Authorization': `Bearer ${session.access_token}`, "Content-Type": "application/json"},
            body: JSON.stringify({
                entryDate: date,
                diaryEntry,
                waterCount,
                waterUnitState,
                stressUnit,
                sleepCount,
                leftFacePhotoPath: paths.left ?? savedDailyEntry?.leftFacePhotoPath ?? null,
                middleFacePhotoPath: paths.middle ?? savedDailyEntry?.middleFacePhotoPath ?? null,
                rightFacePhotoPath: paths.right ?? savedDailyEntry?.rightFacePhotoPath ?? null,
                routineIds: selectedRoutineArray
            })
        })
        await refreshState?.();
    }

    return (
        <>
            <div className="popUpContainer">
                <div className="popUpHeaderContainer">
                    <div className="popUpDateAndButtonContainer">
                        <div>
                            <h2 className="popUpDate">{day} {months[month]} {year}</h2>
                        </div>
                        <button className="getOutOfPopUpButton" onClick={() => {setPopUpStateFalse(); setIsRecordingFalse()}}>X</button>
                    </div>
                </div>
                <hr className="popUpDividerLine"></hr>
                <div className="popUpBodyContainer">
                    <div className="photoAndDiaryContainer">
                        <div className="popUpPhotoContainer">
                            <p className="headlineText">Photos</p>
                            <div className="triplePhotosContainer">
                                <div className="photoContainer">
                                    <input style={{display: "none"}} type="file" id="photoUploadLeft" accept="image/*" onChange={(e) => handlePhotoSubmission("left", e)}/>
                                    <label className="popUpFaceCardImageUpload" htmlFor="photoUploadLeft">
                                        {leftFacePhoto ? (
                                            <img className="uploadedPhotoContainer" src={leftFacePhoto} alt=""/>
                                        ) : (
                                            <div className="textMiddlePhotoContainer">
                                                <p className="textOne">Left</p>
                                            </div>
                                        )}
                                    </label>
                                    {leftFacePhoto ? <button className="deletePhotoButton" type="button" onClick={() => {setLeftFacePhoto(""); setPhotoFiles(prev => ({...prev, ["left"]: null})); document.getElementById("photoUploadLeft").value = ""}}>Remove</button> : null}
                                </div>
                                <div className="photoContainer">
                                    <input style={{display: "none"}} type="file" id="photoUploadMiddle" accept="image/*" onChange={(e) => handlePhotoSubmission("middle", e)}/>
                                    <label className="popUpFaceCardImageUpload" htmlFor="photoUploadMiddle">
                                        {middleFacePhoto ? (
                                            <img className="uploadedPhotoContainer" src={middleFacePhoto} alt=""/>
                                        ) : (
                                            <div className="textMiddlePhotoContainer">
                                                <p className="textOne">Middle</p>
                                            </div>
                                        )}
                                    </label>
                                    {middleFacePhoto ? <button className="deletePhotoButton" type="button" onClick={() => {setMiddleFacePhoto(""); setPhotoFiles(prev => ({...prev, ["middle"]: null})); document.getElementById("photoUploadMiddle").value = ""}}>Remove</button> : null}
                                </div>
                                <div className="photoContainer">
                                    <input style={{display: "none"}} type="file" id="photoUploadRight" accept="image/*" onChange={(e) => handlePhotoSubmission("right", e)} />
                                    <label className="popUpFaceCardImageUpload" htmlFor="photoUploadRight">
                                        {rightFacePhoto ? (
                                            <img className="uploadedPhotoContainer" src={rightFacePhoto} alt=""/>
                                        ) : (
                                            <div className="textMiddlePhotoContainer">
                                                <p className="textOne">Right</p>
                                            </div>
                                        )}
                                    </label>
                                    {rightFacePhoto ? <button className="deletePhotoButton" type="button" onClick={() => {setRightFacePhoto(""); setPhotoFiles(prev => ({...prev, ["right"]: null})); document.getElementById("photoUploadRight").value = ""}}>Remove</button> : null}
                                </div>
                            </div>
                        </div>

                        <div className="popUpDiaryContainer">
                            <div className="photosTitleContainer">
                                <p className="headlineText">Diary</p>
                             </div>
                            <DiaryEntry
                                recognitionRef = {recognitionRef}
                                existingTextRef = {existingTextRef}
                                setIsRecordingFalse = {setIsRecordingFalse}
                                diaryEntry = {diaryEntry}
                                setDiaryEntry = {setDiaryEntry}
                                isRecording = {isRecording}
                                setIsRecording = {setIsRecording}
                            />
                        </div>
                    </div>

                    <div className="popUpRoutineAndLifeStyleFactorContainer">
                        <div className="routinePopUpContainer">
                                <Routine session={session} parentIndex={"popUp"}  selectedRoutineArray={selectedRoutineArray} setSelectedRoutineArray={setSelectedRoutineArray} />
                        </div>
                        <div className="lifeStyleFactorContainer">
                            <div className="lifeStyleFactorHeadlineTextContainer">
                                <p className="headlineText">Lifestyle</p>
                            </div>
                            <div className="lifeStyleFactorCountContainer">
                                <div className="singleLifeStyleFactorContainer">
                                    <p className="factor">Sleep</p>
                                    <div className="counterContainer">
                                        <button className="counterButton" onClick={() => {if(sleepCount > 0){setSleepCount(sleepCount - 1)}}}>  <svg width="10" height="10" viewBox="0 0 12 12" stroke="currentColor" stroke-width="1.75" aria-hidden="true">
                                            <path d="M1 6h10" />
                                        </svg></button>
                                        <p className="countedCounter">{sleepCount} {sleepCount === 1 ? 'Hour': 'Hours'}</p>
                                        <button className="counterButton" onClick={() => {if(sleepCount < 24){setSleepCount(sleepCount + 1)}}}>  <svg width="10" height="10" viewBox="0 0 12 12" stroke="currentColor" stroke-width="1.75" aria-hidden="true">
                                            <path d="M6 1v10M1 6h10" />
                                        </svg></button>
                                    </div>
                                </div>
                                <div className="singleLifeStyleFactorContainer">
                                    <div className="waterIntakeContainer">
                                        <p className="factor">Water</p>
                                        <div className="waterUnitButtonContainer">
                                            {waterUnitState === "Litres" || waterUnitState === "Litre" ?
                                                (<button className="waterUnitButton" onClick={() => setWaterUnitState("Cups")}>Cups</button>)
                                                : (<button className="waterUnitButton" onClick={() => setWaterUnitState("Litres")}>Litres</button>)
                                        }
                                        </div>
                                    </div>
                                    <div className="counterContainer">
                                        <button className="counterButton" onClick={() => {if(waterCount > 0){const next = waterCount - 0.25; setWaterCount(next); waterUnitFunction(next)}}}>  <svg width="10" height="10" viewBox="0 0 12 12" stroke="currentColor" stroke-width="1.75" aria-hidden="true">
                                            <path d="M1 6h10" />
                                        </svg></button>
                                        <p className="countedCounter">{waterCount} {waterUnitState}</p>
                                        <button className="counterButton" onClick={() => {setWaterCount(waterCount + 0.25); waterUnitFunction()}}>  <svg width="10" height="10" viewBox="0 0 12 12" stroke="currentColor" stroke-width="1.75" aria-hidden="true">
                                            <path d="M6 1v10M1 6h10" />
                                        </svg></button>
                                    </div>
                                </div>
                                <div className="singleLifeStyleFactorContainerOne">
                                    <p className="factor">Stress</p>
                                    <div className="counterContainer">
                                        <button className="counterButton" onClick={() => {if(stressCount > 0){const next = stressCount - 1; setStressCount(next); stressUnitFunction(next)}}}><svg xmlns="http://www.w3.org/2000/svg" className={"chevronIconchevronIconLeftBlue"} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg></button>
                                            <p className="countedCounter">{stressUnit}</p>
                                        <button className="counterButton" onClick={() => {if(stressCount < 4){const next = stressCount + 1; setStressCount(next); stressUnitFunction(next)}}}><svg xmlns="http://www.w3.org/2000/svg" className={"chevronIconchevronIconRightBlue"} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg></button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
                <hr className="popUpDividerLine"></hr>
                <div className="submitButtonContainer">
                    {savedDailyEntry ? (
                            <div className="submitAndDeleteEntryContainer">
                                <div className="submitAndDeleteEntryInnerContainer1"></div>
                                <div className="submitAndDeleteEntryInnerContainer2">
                                    <button className="saveEntryButton" onClick={async ()=>{setIsRecordingFalse(); await handleDailyEntryUpdate(diaryEntry, sleepCount, waterCount, waterUnitState, stressUnit, selectedRoutineArray); setPopUpStateFalse();}}><b>Save</b></button>
                                </div>
                                <div className="submitAndDeleteEntryInnerContainer3">
                                    <button className="deleteEntryButton" onClick={() => handleDailyEntryDelete(date)}>Delete Entry</button>
                                </div>


                            </div>
                    ) : (
                        <button className="saveEntryButton" onClick={async ()=>{setIsRecordingFalse(); await handleDailyEntry(diaryEntry, sleepCount, waterCount, waterUnitState, stressUnit, selectedRoutineArray); setPopUpStateFalse()}}><b>Submit</b></button>
                    )}
                </div>
            </div>
        </>
    )
}