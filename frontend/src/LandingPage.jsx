import SignUpButton from "./SignUpButton.jsx";
import OrbField from "./assets/bubble/OrbField.jsx";
import './landingpage.css'
import DemoAnimation from "./assets/animation/DemoAnimation.jsx";
import {Link} from "react-router-dom";

const BUBBLES = [
    { x: 11, y: 22, size: "clamp(152px, calc(124.5px + 7.32vw), 230px)" },
    { x: 40, y: 20, size: "clamp(69px, calc(56.3px + 3.38vw), 105px)" },
    { x: 30, y: 9,  size: "clamp(56px, calc(45.8px + 2.72vw), 85px)" },
    { x: "calc(15% - clamp(0px, calc((1440px - 100vw) * 0.06), 60px))", y: 61, size: "clamp(53px, calc(51.7px + 3.00vw), 75px)" },
    { x: "calc(10% - clamp(0px, calc((1440px - 100vw) * 0.04), 40px))", y: 46, size: "clamp(82px, calc(66.9px + 4.04vw), 125px)" },
    { x: 9,  y: 85, size: "clamp(126px, calc(107.0px + 5.07vw), 180px)" },
    { x: 24, y: 76, size: "clamp(87px, calc(71.2px + 4.23vw), 132px)" },
    { x: 55, y: 82, size: "clamp(73px, calc(60.0px + 3.47vw), 110px)" },
    { x: 42, y: 89, size: "clamp(66px, calc(54.0px + 3.19vw), 100px)" },
    { x: 64, y: 87, size: "clamp(97px, calc(79.4px + 4.69vw), 147px)" },
    { x: 86, y: 80, size: "clamp(144px, calc(117.9px + 6.95vw), 218px)" },
    { x: "calc(89% + clamp(0px, calc((1440px - 100vw) * 0.06), 60px))", y: 47, size: "clamp(81px, calc(74.5px + 4.41vw), 128px)" },
    { x: "calc(84% + clamp(0px, calc((1440px - 100vw) * 0.06), 60px))", y: 59, size: "clamp(51px, calc(41.5px + 2.54vw), 78px)" },
    { x: 85, y: 23, size: "clamp(98px, calc(80.4px + 4.69vw), 148px)" },
    { x: 94, y: 10, size: "clamp(58px, calc(47.4px + 2.82vw), 88px)" },
    { x: 64, y: 16, size: "clamp(138px, calc(123.9px + 3.76vw), 178px)" },
];

function LandingPage() {


  return (

    <>
      <nav className="navbar">
          <div className="landingPageHeaderContainer1">Mutabilis</div>
          <div className="landingPageHeaderContainer3"><SignUpButton text={"Start Tracking"} version={"navbar"}/></div>
      </nav>
        <div className="landingPageScreen">
            <OrbField bubbles={BUBBLES} />
            <div className="landingPageContainer">
                <div className='LandingPageTextContainer'>
                    <h1 className="mutabilisLandingPageText">Your skin is Mutabilis.</h1>
                    <h1 className="mutabilisLandingPageText">Know It.</h1>
                </div>
                <p className="landingPageExplanationText">Track your skin with only three photos and a diary entry everyday, and know what is truly affecting your skin.</p>
                <div className="heroButtonContainer">
                    <div className="landingPageRedirectButtonContainer"><SignUpButton text={"Start Tracking"} version={"hero"}/></div>
                    <div className="landingPageRedirectButtonContainer"><button className="landingPageDemoRedirectButton">Watch the Demo</button></div>
                </div>
            </div>
        </div>
        <div className="animationContainer">
            <DemoAnimation />
        </div>
        <div className="landingPageScreenInformation">
            <div className="landingPageInformationContainer">
                <hr className="landingPageDivider"/>
                <div className="landingPageThreeTextContainer">
                    <div className="individualLandingPageTextContainer">
                        <div className="landingPageHeaderText">Three photos a day</div>
                        <div className="landingPageDescriptionText">Take a front, left and right photo of your face daily to track changes over time and get AI analysis. </div>
                    </div>
                    <div className="individualLandingPageTextContainer">
                        <div className="landingPageHeaderText">A short diary</div>
                        <div className="landingPageDescriptionText">Document the events of your day, what you ate, and what touched your face, you never know what lifestyle patterns may be affecting your skin.</div>
                    </div>
                    <div className="individualLandingPageTextContainer">
                        <div className="landingPageHeaderText">Ask about any day</div>
                        <div className="landingPageDescriptionText">Select days on the calendar and ask why your skin went the way it did. Answers point to specific lifestyle patterns and products allowing you to be more confident about your skin.</div>
                    </div>
                </div>
            </div>
        </div>
        <div className="privacyPolicyContainer">
            <div className="centerPrivacyPolicyContainer">
                <Link to="/privacy" className="privacyPolicyLink">Privacy Policy</Link>
            </div>
        </div>
    </>
  )
}

export default LandingPage;
