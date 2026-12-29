const cheerio = require("cheerio");
const fetch = require("node-fetch");

function getRunnerData(
  runnerJqElement,
  target,
  milestone,
  isVolunteeringMilestone
) {
  return {
    target,
    milestone,
    name: runnerJqElement.attr("data-name"),
    club: runnerJqElement.attr("data-club"),
    ageGroup: runnerJqElement.attr("data-agegroup"),
    gender: runnerJqElement.attr("data-gender"),
    position: runnerJqElement.attr("data-position"),
    runs: runnerJqElement.attr("data-runs"),
    volunteers: runnerJqElement.attr("data-vols"),
    agegrade: runnerJqElement.attr("data-agegrade"),
    achievement: runnerJqElement.attr("data-achievement"),
    volunteering: !!isVolunteeringMilestone,
  };
}

function getNextSaturday() {
  const now = new Date();

  const nextSaturday = new Date(
    now.setDate(now.getDate() + ((7 - now.getDay() + 6) % 7 || 7))
  );

  return nextSaturday;
}

async function getMilestones(resultsPage) {
  console.log(`Attempting to calculate milestones for "${resultsPage}"`);

  console.log("Retrieving webpage");
  const response = await fetch(resultsPage, {
    headers: {
      "User-Agent":
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:100.0) Gecko/20100101 Firefox/100.0",
    },
  });
  const latestResultsPage = await response.text();

  console.log("Parsing content");
  const $ = cheerio.load(latestResultsPage);

  console.log("Iterating parkrunners");

  const runners = [];
  const rows = $("tr.Results-table-row");
  rows.each(function () {
    const runner = $(this);
    const completedRuns = parseInt(runner.attr("data-runs"), 10);

    if (completedRuns == 9) {
      runners.push(getRunnerData(runner, 10, "10th Parkrun"));
    } else if (completedRuns == 24) {
      runners.push(getRunnerData(runner, 25, "25th Parkrun"));
    } else if ((completedRuns + 1) % 50 == 0) {
      runners.push(
        getRunnerData(runner, completedRuns + 1, `${completedRuns + 1}th Parkrun`)
      );
    }

    const volunteerCount = parseInt(runner.attr("data-vols"), 10);

    if (volunteerCount == 24) {
      runners.push(
        getRunnerData(runner, 25, "Possibly 25th Time Volunteering", true)
      );
    } else if ((volunteerCount + 1) % 50 == 0) {
      runners.push(
        getRunnerData(
          runner,
          volunteerCount + 1,
          `Possibly ${volunteerCount + 1}th Time Volunteering`,
          true
        )
      );
    }
  });

  // Find next Saturday
  const nextSaturday = getNextSaturday();

  // Build message
  let milestoneText = `Parkrun milestones for ${nextSaturday.getDate()}/${
    nextSaturday.getMonth() + 1
  }/${nextSaturday.getFullYear()}:\n\n`;

  runners
    .sort((a, b) => {
      if (a.volunteering && !b.volunteering) return 1;
      else if (!a.volunteering && b.volunteering) return -1;
      else if (a.volunteering) {
        // Okay so both are volunteers, compare that asc
        return a.volunteers - b.volunteers;
      }

      // Not volunteering so sort by runs asc
      return a.runs - b.runs;
    })
    .forEach((runner) => {
      milestoneText += `${runner.name} (${runner.gender} ${runner.ageGroup})\n${runner.milestone} - (${runner.runs} runs, ${runner.volunteers} volunteers as of last week)\n\n`;
    });

  milestoneText += "\nEND OF LIST";

  return {
    date: nextSaturday.toISOString(),
    finishers: rows.length,
    runners,
    text: milestoneText,
  };
}

module.exports = {
  getMilestones,
};
