// Vikunja is a to-do list application to facilitate your life.
// Copyright 2018-present Vikunja and contributors. All rights reserved.
//
// This program is free software: you can redistribute it and/or modify
// it under the terms of the GNU Affero General Public License as published by
// the Free Software Foundation, either version 3 of the License, or
// (at your option) any later version.
//
// This program is distributed in the hope that it will be useful,
// but WITHOUT ANY WARRANTY; without even the implied warranty of
// MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
// GNU Affero General Public License for more details.
//
// You should have received a copy of the GNU Affero General Public License
// along with this program.  If not, see <https://www.gnu.org/licenses/>.

package caldav

// Tests for #3483: saved filters and the favorites project are exposed as CalDAV
// collections, but they aggregate tasks living in real projects.

import (
	"strconv"
	"testing"

	"code.vikunja.io/api/pkg/db"
	"code.vikunja.io/api/pkg/models"
	"code.vikunja.io/api/pkg/user"

	"github.com/samedi/caldav-go/errs"
	"github.com/stretchr/testify/require"
)

// Tasks 40-46 in the fixtures are the only ones with a caldav uid; they are due
// 2023-03-01 and belong to user 15's projects 36 and 38.
const caldavFilterMatchingTasks = `due_date > '2023-01-01T00:00:00+00:00'`

var caldavFilterUser = &user.User{ID: 15, Username: "user15"}

// insertSavedFilter creates a saved filter and returns the pseudo project ID it is
// addressed by over CalDAV.
func insertSavedFilter(t *testing.T, filter string) int64 {
	t.Helper()

	s := db.NewSession()
	defer s.Close()

	sf := &models.SavedFilter{
		Title:   "caldav test filter",
		OwnerID: caldavFilterUser.ID,
		Filters: &models.TaskCollection{Filter: filter},
	}
	_, err := s.Insert(sf)
	require.NoError(t, err)
	require.NoError(t, s.Commit())

	return -sf.ID - 1
}

func filterStorage(pseudoProjectID int64) *VikunjaCaldavProjectStorage {
	return &VikunjaCaldavProjectStorage{
		project: &models.ProjectWithTasksAndBuckets{Project: models.Project{ID: pseudoProjectID}},
		user:    caldavFilterUser,
	}
}

func projectPath(projectID int64) string {
	return ProjectBasePath + "/" + strconv.FormatInt(projectID, 10) + "/"
}

func TestSavedFilterCollection_ReadOnly(t *testing.T) {
	const taskContent = `BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//Vikunja Todo App//EN
BEGIN:VTODO
UID:uid-caldav-new
DTSTAMP:20230301T073337Z
SUMMARY:New task
END:VTODO
END:VCALENDAR`

	t.Run("create is forbidden", func(t *testing.T) {
		db.LoadAndAssertFixtures(t)

		pseudoID := insertSavedFilter(t, caldavFilterMatchingTasks)
		storage := filterStorage(pseudoID)
		storage.task = &models.Task{UID: "uid-caldav-new"}

		_, err := storage.CreateResource(projectPath(pseudoID)+"uid-caldav-new.ics", taskContent)
		require.ErrorIs(t, err, errs.ForbiddenError)
		db.AssertMissing(t, "tasks", map[string]interface{}{"uid": "uid-caldav-new"})
	})

	t.Run("update is forbidden", func(t *testing.T) {
		db.LoadAndAssertFixtures(t)

		pseudoID := insertSavedFilter(t, caldavFilterMatchingTasks)
		storage := filterStorage(pseudoID)
		storage.task = &models.Task{ID: 40, UID: "uid-caldav-test"}

		_, err := storage.UpdateResource(projectPath(pseudoID)+"uid-caldav-test.ics", taskContent)
		require.ErrorIs(t, err, errs.ForbiddenError)
	})

	t.Run("delete is forbidden", func(t *testing.T) {
		db.LoadAndAssertFixtures(t)

		pseudoID := insertSavedFilter(t, caldavFilterMatchingTasks)
		storage := filterStorage(pseudoID)
		storage.task = &models.Task{ID: 40, UID: "uid-caldav-test"}

		err := storage.DeleteResource(projectPath(pseudoID) + "uid-caldav-test.ics")
		require.ErrorIs(t, err, errs.ForbiddenError)
		db.AssertExists(t, "tasks", map[string]interface{}{"id": 40}, false)
	})

	t.Run("favorites are forbidden too", func(t *testing.T) {
		db.LoadAndAssertFixtures(t)

		storage := filterStorage(models.FavoritesPseudoProjectID)
		storage.task = &models.Task{UID: "uid-caldav-new"}

		_, err := storage.CreateResource("/dav/projects/-1/uid-caldav-new.ics", taskContent)
		require.ErrorIs(t, err, errs.ForbiddenError)
		db.AssertMissing(t, "tasks", map[string]interface{}{"uid": "uid-caldav-new"})
	})
}
