import { initializeApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";
import { addDoc, collection, getDocs, getFirestore } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyBY1DdFtdeeCrEGh2Y0waxDGb1tpt7P8d4",
  authDomain: "scii-d3f40.firebaseapp.com",
  projectId: "scii-d3f40",
  storageBucket: "scii-d3f40.firebasestorage.app",
  messagingSenderId: "737673083241",
  appId: "1:737673083241:web:3088d140d8c35b7d9c25f8"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const jobsCollection = collection(db, "jobs");
let jobs = [];
let jobsLoaded = false;
let jobsLoadError = "";
let incompleteJobsCount = 0;
let signedInUser = null;
let authInitializationError = "";
let resolveAuthInitialized;
const authInitialized = new Promise(function (resolve) {
  resolveAuthInitialized = resolve;
});

let savedJobs = JSON.parse(localStorage.getItem("jobro.favorites.v1"));
if (savedJobs === null) {
  savedJobs = [];
}

let applications = JSON.parse(localStorage.getItem("jobro.applications.v1"));
if (applications === null) {
  applications = [];
}

let currentPage = "jobs";
let selectedJobId = "";

onAuthStateChanged(auth, function (user) {
  signedInUser = user;
  authInitializationError = "";
  if (!user) {
    document.getElementById("job-form-panel").style.display = "none";
  }
  resolveAuthInitialized(user);
}, function (error) {
  authInitializationError = error.message;
  resolveAuthInitialized(null);
});

let jobList = document.getElementById("job-list");
let searchInput = document.getElementById("search-input");
let typeFilter = document.getElementById("type-filter");
let locationFilter = document.getElementById("location-filter");

function saveFavorites() {
  localStorage.setItem("jobro.favorites.v1", JSON.stringify(savedJobs));
}

function saveApplications() {
  localStorage.setItem("jobro.applications.v1", JSON.stringify(applications));
}

function addEmptyMessage(title, message) {
  let emptyMessage = document.createElement("div");
  emptyMessage.className = "empty-message";

  let heading = document.createElement("h3");
  heading.textContent = title;

  let paragraph = document.createElement("p");
  paragraph.textContent = message;

  emptyMessage.appendChild(heading);
  emptyMessage.appendChild(paragraph);
  jobList.appendChild(emptyMessage);
}

async function getAllJobs() {
  try {
    const querySnapshot = await getDocs(jobsCollection);

    jobs = [];
    incompleteJobsCount = 0;
    querySnapshot.forEach(function (jobDocument) {
      const data = jobDocument.data();
      const job = {
        id: jobDocument.id,
        title: data.title || data["Job Title"] || "",
        company: data.company || data.Company || "",
        location: data.location || data.Location || "",
        type: data.type || data["Job Type"] || "",
        salary: data.salary || data.Salary || "",
        description: data.description || data["Job Details"] || "",
        posted: data.posted || data.postedAt || "recently"
      };

      if (!job.title || !job.company || !job.location || !job.type || !job.description) {
        incompleteJobsCount++;
        return;
      }

      jobs.push(job);
    });

    jobsLoaded = true;
    jobsLoadError = "";
    showPage(currentPage);
  } catch (error) {
    console.log(error.message);
    jobsLoaded = true;
    jobsLoadError = error.message;
    displayJobs();
  }
}

function updateLocationOptions() {
  let oldLocation = locationFilter.value;
  let locations = [];

  jobs.forEach(function (job) {
    let alreadyAdded = locations.find(function (location) {
      return location === job.location;
    });

    if (!alreadyAdded) {
      locations.push(job.location);
    }
  });

  locationFilter.innerHTML = "";

  let allLocations = document.createElement("option");
  allLocations.value = "";
  allLocations.textContent = "All locations";
  locationFilter.appendChild(allLocations);

  locations.forEach(function (location) {
    let option = document.createElement("option");
    option.value = location;
    option.textContent = location;
    locationFilter.appendChild(option);
  });

  locationFilter.value = oldLocation;
}

function makeJobCard(job) {
  let card = document.createElement("div");
  card.className = "job-card";

  let top = document.createElement("div");
  top.className = "job-card-top";

  let titleArea = document.createElement("div");
  let title = document.createElement("h3");
  title.textContent = job.title;

  let company = document.createElement("p");
  company.className = "company-name";
  company.textContent = job.company;

  titleArea.appendChild(title);
  titleArea.appendChild(company);

  let saveButton = document.createElement("button");
  saveButton.type = "button";
  saveButton.className = "save-button";

  let savedIndex = savedJobs.findIndex(function (savedJobId) {
    return savedJobId === job.id;
  });
  saveButton.textContent = savedIndex === -1 ? "Save job" : "Saved";

  saveButton.addEventListener("click", function () {
    let currentIndex = savedJobs.findIndex(function (savedJobId) {
      return savedJobId === job.id;
    });

    if (currentIndex === -1) {
      savedJobs.push(job.id);
    } else {
      savedJobs.splice(currentIndex, 1);
    }

    saveFavorites();
    showPage(currentPage);
  });

  top.appendChild(titleArea);
  top.appendChild(saveButton);
  card.appendChild(top);

  let description = document.createElement("p");
  description.className = "job-description";
  description.textContent = job.description;
  card.appendChild(description);

  let details = document.createElement("div");
  details.className = "job-details";

  let jobType = document.createElement("span");
  jobType.textContent = job.type;
  details.appendChild(jobType);

  let jobLocation = document.createElement("span");
  jobLocation.textContent = job.location;
  details.appendChild(jobLocation);

  if (job.salary) {
    let salary = document.createElement("span");
    salary.textContent = job.salary;
    details.appendChild(salary);
  }

  card.appendChild(details);

  let bottom = document.createElement("div");
  bottom.className = "job-card-bottom";

  let posted = document.createElement("p");
  posted.textContent = "Posted " + job.posted;
  bottom.appendChild(posted);

  let applyButton = document.createElement("button");
  applyButton.type = "button";

  let existingApplication = applications.find(function (application) {
    return application.jobId === job.id;
  });

  applyButton.textContent = existingApplication ? "Applied" : "Apply now";
  applyButton.addEventListener("click", function () {
    if (existingApplication) {
      showPage("applications");
    } else {
      selectedJobId = job.id;
      document.getElementById("application-job-name").textContent =
        job.title + " at " + job.company;
      document.getElementById("application-form-panel").style.display = "block";
      document.getElementById("job-form-panel").style.display = "none";
    }
  });

  bottom.appendChild(applyButton);
  card.appendChild(bottom);

  return card;
}

function displayJobs() {
  updateLocationOptions();
  jobList.innerHTML = "";

  let searchText = searchInput.value.toLowerCase().trim();

  let shownJobs = jobs.filter(function (job) {
    let titleMatches = job.title.toLowerCase().includes(searchText);
    let companyMatches = job.company.toLowerCase().includes(searchText);
    let typeMatches = typeFilter.value === "" || job.type === typeFilter.value;
    let locationMatches = locationFilter.value === "" || job.location === locationFilter.value;

    return (searchText === "" || titleMatches || companyMatches) && typeMatches && locationMatches;
  });

  if (currentPage === "saved") {
    shownJobs = shownJobs.filter(function (job) {
      return savedJobs.find(function (savedJobId) {
        return savedJobId === job.id;
      });
    });
  }

  document.getElementById("list-heading").textContent =
    currentPage === "saved" ? "Saved for later" : "A few good openings";
  document.getElementById("list-subheading").textContent =
    currentPage === "saved"
      ? "The roles you bookmarked are right here."
      : "Take a look around. Your next chapter might be here.";
  document.getElementById("result-count").textContent =
    shownJobs.length + (shownJobs.length === 1 ? " role" : " roles");
  document.getElementById("open-count").textContent = jobs.length;
  document.getElementById("saved-count").textContent = savedJobs.length;

  if (!jobsLoaded) {
    addEmptyMessage("Loading jobs...", "Please wait while Jobro gets the latest listings.");
  } else if (jobsLoadError !== "") {
    addEmptyMessage("Jobs could not be loaded.", jobsLoadError);
  } else {
    if (incompleteJobsCount > 0) {
      addEmptyMessage(
        "Some listings need more details.",
        incompleteJobsCount + " Firestore listing(s) are missing a title, company, location, job type, or description."
      );
    }

    if (shownJobs.length === 0 && incompleteJobsCount === 0) {
      if (currentPage === "saved") {
        addEmptyMessage("Nothing saved just yet.", "Save a job and it will be waiting here.");
      } else {
        addEmptyMessage("No roles found.", "Try changing your search or filters.");
      }
    }
  }

  shownJobs.forEach(function (job) {
    jobList.appendChild(makeJobCard(job));
  });
}

function displayApplications() {
  jobList.innerHTML = "";

  document.getElementById("list-heading").textContent = "Your applications";
  document.getElementById("list-subheading").textContent =
    "A little overview of where things stand.";
  document.getElementById("result-count").textContent =
    applications.length + (applications.length === 1 ? " application" : " applications");

  if (applications.length === 0) {
    addEmptyMessage("No applications yet.", "Apply to a role and you can track it here.");
    return;
  }

  applications.forEach(function (application) {
    let job = jobs.find(function (jobItem) {
      return jobItem.id === application.jobId;
    });

    let card = document.createElement("div");
    card.className = "application-card";

    let jobInfo = document.createElement("div");
    let title = document.createElement("h3");
    title.textContent = job ? job.title : "Removed listing";

    let company = document.createElement("p");
    company.textContent = job ? job.company : "This listing is not available.";

    jobInfo.appendChild(title);
    jobInfo.appendChild(company);

    let statusLabel = document.createElement("label");
    statusLabel.className = "status-label";
    statusLabel.textContent = "Status";

    let statusSelect = document.createElement("select");
    statusSelect.className = "status-select";

    let statuses = ["Submitted", "Reviewing", "Interview", "Offer", "Rejected"];
    statuses.forEach(function (status) {
      let option = document.createElement("option");
      option.value = status;
      option.textContent = status;
      statusSelect.appendChild(option);
    });
    statusSelect.value = application.status;

    statusSelect.addEventListener("change", function () {
      application.status = statusSelect.value;
      saveApplications();
    });

    card.appendChild(jobInfo);
    statusLabel.appendChild(statusSelect);
    card.appendChild(statusLabel);
    jobList.appendChild(card);
  });
}

function showPage(pageName) {
  currentPage = pageName;

  document.getElementById("jobs-button").className = "";
  document.getElementById("saved-button").className = "";
  document.getElementById("applications-button").className = "";

  if (pageName === "jobs") {
    document.getElementById("jobs-button").className = "active";
  } else if (pageName === "saved") {
    document.getElementById("saved-button").className = "active";
  } else {
    document.getElementById("applications-button").className = "active";
  }

  document.getElementById("hero").style.display = pageName === "jobs" ? "flex" : "none";
  document.getElementById("search-panel").style.display =
    pageName === "applications" ? "none" : "flex";
  document.getElementById("side-card").style.display =
    pageName === "jobs" ? "block" : "none";
  document.getElementById("job-form-panel").style.display = "none";
  document.getElementById("application-form-panel").style.display = "none";

  if (pageName === "applications") {
    displayApplications();
  } else {
    displayJobs();
  }
}

document.getElementById("jobs-button").addEventListener("click", function () {
  showPage("jobs");
});

document.getElementById("home-link").addEventListener("click", function (event) {
  event.preventDefault();
  showPage("jobs");
});

document.getElementById("saved-button").addEventListener("click", function () {
  showPage("saved");
});

document.getElementById("applications-button").addEventListener("click", function () {
  showPage("applications");
});

document.getElementById("explore-button").addEventListener("click", function () {
  searchInput.focus();
});

document.getElementById("search-button").addEventListener("click", displayJobs);
searchInput.addEventListener("input", displayJobs);
typeFilter.addEventListener("change", displayJobs);
locationFilter.addEventListener("change", displayJobs);

document.getElementById("show-job-form").addEventListener("click", async function () {
  await authInitialized;
  if (authInitializationError !== "") {
    alert("Could not verify your account: " + authInitializationError);
    return;
  }
  if (!signedInUser) {
    window.location.href = "signup.html";
    return;
  }

  document.getElementById("job-form-panel").style.display = "block";
  document.getElementById("application-form-panel").style.display = "none";
});

document.getElementById("cancel-job-form").addEventListener("click", function () {
  document.getElementById("job-form-panel").style.display = "none";
});

document.getElementById("job-form").addEventListener("submit", async function (event) {
  event.preventDefault();
  await authInitialized;
  if (authInitializationError !== "") {
    document.getElementById("job-form-message").textContent =
      "Could not verify your account: " + authInitializationError;
    document.getElementById("job-form-message").className = "error";
    return;
  }
  if (!signedInUser) {
    window.location.href = "signup.html";
    return;
  }

  let title = document.getElementById("job-title").value.trim();
  let company = document.getElementById("job-company").value.trim();
  let location = document.getElementById("job-location").value.trim();
  let type = document.getElementById("job-type").value;
  let salary = document.getElementById("job-salary").value.trim();
  let description = document.getElementById("job-description").value.trim();

  if (title === "" || company === "" || location === "" || description === "") {
    alert("Please fill in the required job details.");
    return;
  }

  let newJob = {
    title: title,
    company: company,
    location: location,
    type: type,
    salary: salary,
    description: description,
    posted: "Today"
  };

  let submitButton = event.currentTarget.querySelector('button[type="submit"]');
  let message = document.getElementById("job-form-message");
  submitButton.disabled = true;
  message.textContent = "Publishing your job...";
  message.className = "";

  try {
    const docRef = await addDoc(jobsCollection, newJob);
    newJob.id = docRef.id;
    jobs.unshift(newJob);
    jobsLoaded = true;
    jobsLoadError = "";
    document.getElementById("job-form").reset();
    searchInput.value = "";
    typeFilter.value = "";
    locationFilter.value = "";
    message.textContent = "Job published successfully.";
    message.className = "success";
    showPage("jobs");
  } catch (error) {
    console.log(error.message);
    message.textContent = "The job could not be published: " + error.message;
    message.className = "error";
  }

  submitButton.disabled = false;
});

document.getElementById("cancel-application").addEventListener("click", function () {
  document.getElementById("application-form-panel").style.display = "none";
});

document.getElementById("application-form").addEventListener("submit", function (event) {
  event.preventDefault();

  let name = document.getElementById("applicant-name").value.trim();
  let email = document.getElementById("applicant-email").value.trim();
  let note = document.getElementById("applicant-note").value.trim();

  if (name === "" || email === "") {
    alert("Please enter your name and email.");
    return;
  }

  let application = {
    id: applications.length + 1,
    jobId: selectedJobId,
    name: name,
    email: email,
    note: note,
    appliedAt: new Date().toLocaleDateString(),
    status: "Submitted"
  };

  applications.push(application);
  saveApplications();
  document.getElementById("application-form").reset();
  showPage("applications");
});

showPage("jobs");
getAllJobs();
