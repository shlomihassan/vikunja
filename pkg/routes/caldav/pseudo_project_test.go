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
	"strings"
	"testing"

	"code.vikunja.io/api/pkg/db"
	"code.vikunja.io/api/pkg/models"
	"code.vikunja.io/api/pkg/user"

	"github.com/samedi/caldav-go/errs"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

// Tasks 40-46 in the fixtures are the only ones with a caldav uid; they are due
// 2023-03-01 and belong to user 15's projects 36 and 38.
const caldavFilterMatchingTasks = `due_date > '2023-01-01T00:00:00+00:00'`
const caldavFilterMatchingNothing = `done = true && due_date > '2023-01-01T00:00:00+00:00'`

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

func TestTaskURL(t *testing.T) {
	task := &models.Task{ProjectID: 36, UID: "uid-caldav-test"}

	assert.Equal(t, "/dav/projects/36/uid-caldav-test.ics", taskURL(36, task))
	assert.Equal(t, "/dav/projects/-3/uid-caldav-test.ics", taskURL(-3, task))
	assert.Equal(t, "/dav/projects/-1/uid-caldav-test.ics", taskURL(models.FavoritesPseudoProjectID, task))
}

func TestSavedFilterCollection_ChildHrefs(t *testing.T) {
	db.LoadAndAssertFixtures(t)

	pseudoID := insertSavedFilter(t, caldavFilterMatchingTasks)
	rpath := projectPath(pseudoID)

	resources, err := filterStorage(pseudoID).GetResources(rpath, true)
	require.NoError(t, err)
	require.Greater(t, len(resources), 1, "the filter must report its tasks as children")

	// resources[0] is the collection itself; caldav-go strips its trailing slash.
	for _, r := range resources[1:] {
		assert.True(t, strings.HasPrefix(r.Path, rpath),
			"href %q must be nested under the collection %q", r.Path, rpath)
	}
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

func TestGetResource_PseudoCollectionMembership(t *testing.T) {
	t.Run("serves a task the filter contains", func(t *testing.T) {
		db.LoadAndAssertFixtures(t)

		pseudoID := insertSavedFilter(t, caldavFilterMatchingTasks)
		storage := filterStorage(pseudoID)
		storage.task = &models.Task{UID: "uid-caldav-test"}

		_, found, err := storage.GetResource(projectPath(pseudoID) + "uid-caldav-test.ics")
		require.NoError(t, err)
		assert.True(t, found)
	})

	t.Run("hides a task the filter does not contain", func(t *testing.T) {
		db.LoadAndAssertFixtures(t)

		pseudoID := insertSavedFilter(t, caldavFilterMatchingNothing)
		storage := filterStorage(pseudoID)
		storage.task = &models.Task{UID: "uid-caldav-test"}

		_, _, err := storage.GetResource(projectPath(pseudoID) + "uid-caldav-test.ics")
		require.ErrorIs(t, err, errs.ResourceNotFoundError)
	})

	t.Run("still rejects a mismatching real project", func(t *testing.T) {
		db.LoadAndAssertFixtures(t)

		storage := filterStorage(38)
		storage.task = &models.Task{UID: "uid-caldav-test"}

		_, _, err := storage.GetResource("/dav/projects/38/uid-caldav-test.ics")
		require.ErrorIs(t, err, errs.ResourceNotFoundError)
	})
}

func TestGetResourcesByList_PseudoCollection(t *testing.T) {
	t.Run("returns tasks of the filter under the filter path", func(t *testing.T) {
		db.LoadAndAssertFixtures(t)

		pseudoID := insertSavedFilter(t, caldavFilterMatchingTasks)
		href := projectPath(pseudoID) + "uid-caldav-test.ics"

		resources, err := filterStorage(pseudoID).GetResourcesByList([]string{href})
		require.NoError(t, err)
		require.Len(t, resources, 1)
		assert.Equal(t, href, resources[0].Path)
	})

	t.Run("drops tasks the filter does not contain", func(t *testing.T) {
		db.LoadAndAssertFixtures(t)

		pseudoID := insertSavedFilter(t, caldavFilterMatchingNothing)

		resources, err := filterStorage(pseudoID).GetResourcesByList([]string{
			projectPath(pseudoID) + "uid-caldav-test.ics",
		})
		require.NoError(t, err)
		assert.Empty(t, resources)
	})

	t.Run("drops hrefs of a foreign pseudo collection", func(t *testing.T) {
		db.LoadAndAssertFixtures(t)

		pseudoID := insertSavedFilter(t, caldavFilterMatchingTasks)
		otherPseudoID := pseudoID - 1

		resources, err := filterStorage(pseudoID).GetResourcesByList([]string{
			projectPath(otherPseudoID) + "uid-caldav-test.ics",
		})
		require.NoError(t, err)
		assert.Empty(t, resources)
	})
}
